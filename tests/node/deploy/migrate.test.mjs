import { test } from "node:test"
import assert from "node:assert/strict"
import { readMigrationFiles } from "drizzle-orm/migrator"
import { readFile } from "node:fs/promises"
import {
  migrationTarget,
  validateMigrationSql,
  pendingMigrations,
  runMigration,
} from "../../../deploy/migrate.mjs"

const migration = {
  name: "20261207220000_current_schema",
  hash: "hash",
  sql: ['CREATE TABLE "wp_options" (id int);'],
}
test("requires a dedicated direct URL and explicit apply target", () => {
  assert.throws(() => migrationTarget({}, []), /MIGRATION_DATABASE_URL/)
  const env = {
    MIGRATION_DATABASE_URL: "postgres://user:secret@staging-db:5432/news",
  }
  assert.throws(() => migrationTarget(env, ["--apply"]), /confirmation/)
  assert.throws(
    () =>
      migrationTarget(env, [
        "--apply",
        "--expect-host",
        "production",
        "--expect-database",
        "news",
      ]),
    /confirmation/
  )
  assert.equal(
    migrationTarget(env, [
      "--expect-host",
      "staging-db",
      "--expect-database",
      "news",
      "--apply",
    ]).database,
    "news"
  )
})
test("rejects destructive and data-changing SQL including chained statements", () => {
  for (const sql of [
    'DROP TABLE "wp_posts";',
    'TRUNCATE "wp_posts";',
    'DELETE FROM "wp_posts";',
    "UPDATE \"wp_posts\" SET post_title = 'x';",
    'ALTER TABLE "wp_posts" DROP COLUMN post_title;',
    "CREATE TABLE x(id int); DROP TABLE y;",
  ]) {
    assert.throws(() => validateMigrationSql([sql]), /review/)
  }
  validateMigrationSql([
    'CREATE TABLE "wp_posts" (id int);',
    'ALTER TABLE "wp_posts" ADD CONSTRAINT fk FOREIGN KEY (id) REFERENCES "user"(id) ON DELETE CASCADE;',
  ])
})
test("detects edited, missing and out-of-order applied history", () => {
  assert.deepEqual(pendingMigrations([migration], []), [migration])
  assert.deepEqual(
    pendingMigrations([migration], [{ name: migration.name, hash: "hash" }]),
    []
  )
  assert.throws(
    () =>
      pendingMigrations(
        [migration],
        [{ name: migration.name, hash: "changed" }]
      ),
    /history/
  )
  assert.throws(
    () => pendingMigrations([], [{ name: migration.name, hash: "hash" }]),
    /history/
  )
})
const harness = ({ existing = [], history = [] } = {}) => {
  const writes = []
  const client = {
    async query(sql) {
      if (sql.includes("current_database"))
        return { rows: [{ database: "news" }] }
      if (sql.includes("to_regclass"))
        return {
          rows: [
            {
              ledger: history.length ? "drizzle.__pressforge_migrations" : null,
            },
          ],
        }
      if (sql.includes("SELECT name, hash")) return { rows: history }
      if (sql.includes("information_schema.tables")) return { rows: existing }
      writes.push(sql)
      return { rows: [] }
    },
  }
  let applied = 0
  return {
    client,
    writes,
    migrate: async () => {
      applied++
    },
    applied: () => applied,
  }
}
test("preview never runs migrations or creates metadata", async () => {
  const h = harness()
  await runMigration({
    ...h,
    migrations: [migration],
    database: "news",
    apply: false,
    log: () => {},
  })
  assert.equal(h.applied(), 0)
  assert.deepEqual(h.writes, [])
})
test("refuses to initialise an existing untracked database", async () => {
  const h = harness({ existing: [{ table_name: "wp_posts" }] })
  await assert.rejects(
    runMigration({
      ...h,
      migrations: [migration],
      database: "news",
      apply: true,
      log: () => {},
    }),
    /existing.*database/
  )
  assert.equal(h.applied(), 0)
})
test("applies explicitly and is a no-op when already current", async () => {
  const h = harness()
  await runMigration({
    ...h,
    migrations: [migration],
    database: "news",
    apply: true,
    log: () => {},
  })
  assert.equal(h.applied(), 1)
  assert.ok(h.writes.some((sql) => sql.includes("pg_advisory_lock")))
  assert.ok(h.writes.some((sql) => sql.includes("pg_advisory_unlock")))
  const current = harness({ history: [{ name: migration.name, hash: "hash" }] })
  await runMigration({
    ...current,
    migrations: [migration],
    database: "news",
    apply: true,
    log: () => {},
  })
  assert.equal(current.applied(), 0)
})
test("packaged baseline is additive and includes the current CMS tables", async () => {
  const migrations = readMigrationFiles({
    migrationsFolder: "deploy/migrations",
  })
  assert.ok(migrations.length)
  for (const item of migrations) validateMigrationSql(item.sql)
  const sql = migrations.flatMap((item) => item.sql).join("\n")
  for (const table of [
    "wp_options",
    "wp_posts",
    "user",
    "cms_languages",
    "cms_newsletter_subscribers",
  ])
    assert.ok(sql.includes(`CREATE TABLE "${table}"`))
  const dockerfile = await readFile("Dockerfile", "utf8")
  assert.ok(dockerfile.includes("/app/deploy/migrations ./deploy/migrations"))
  assert.ok(dockerfile.includes('CMD ["node", "deploy/server.mjs"]'))
  assert.ok(!dockerfile.includes("RUN node deploy/migrate"))
})
test("failed apply releases its lock without attempting reset or retry", async () => {
  const h = harness()
  await assert.rejects(
    runMigration({
      ...h,
      migrations: [migration],
      database: "news",
      apply: true,
      log: () => {},
      migrate: async () => {
        throw new Error("DDL failure")
      },
    }),
    /DDL failure/
  )
  assert.ok(h.writes.some((sql) => sql.includes("pg_advisory_unlock")))
  assert.ok(!h.writes.some((sql) => /DROP|TRUNCATE|DELETE|RESET/.test(sql)))
})
