import { fileURLToPath } from "node:url"
import { resolve } from "node:path"
import { Client } from "pg"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { readMigrationFiles } from "drizzle-orm/migrator"

export function migrationTarget(env, args) {
  if (!env.MIGRATION_DATABASE_URL)
    throw new Error(
      "Set MIGRATION_DATABASE_URL to the direct database URL; application DATABASE_URL is never used"
    )
  const url = new URL(env.MIGRATION_DATABASE_URL)
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.pathname.slice(1)
  )
    throw new Error("Invalid migration database URL")
  if (url.port === "6432" || url.hostname === "pgbouncer")
    throw new Error("Use the direct PostgreSQL connection, not PgBouncer")
  const allowed = new Set(["--apply", "--expect-host", "--expect-database"])
  const options = {}
  for (let i = 0; i < args.length; i++) {
    const key = args[i]
    if (!allowed.has(key) || Object.hasOwn(options, key))
      throw new Error("Unknown or repeated migration argument")
    options[key] = key === "--apply" ? true : args[++i]
    if (
      !options[key] ||
      (typeof options[key] === "string" && options[key].startsWith("--"))
    )
      throw new Error("Missing migration argument")
  }
  const database = decodeURIComponent(url.pathname.slice(1))
  if (
    options["--apply"] &&
    (options["--expect-host"] !== url.hostname ||
      options["--expect-database"] !== database)
  )
    throw new Error("Explicit host and database confirmation required")
  return {
    host: url.hostname,
    port: url.port || "5432",
    database,
    apply: !!options["--apply"],
  }
}

// Conservative guard for reviewed, shipped DDL, not a general-purpose SQL sandbox.
// No escape hatch for resets, destructive SQL or data migrations.
export function validateMigrationSql(chunks) {
  for (const chunk of chunks) {
    const clean = chunk
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/--[^\n]*/g, " ")
    for (const statement of clean
      .split(";")
      .map((value) => value.trim())
      .filter(Boolean)) {
      const create =
        /^CREATE\s+(?:TABLE|(?:UNIQUE\s+)?INDEX|TYPE|SCHEMA|SEQUENCE)\b/i.test(
          statement
        )
      const add =
        /^ALTER\s+TABLE\s+(?:"[^"]+"|[\w.]+)\s+ADD\s+(?:COLUMN|CONSTRAINT)\b/i.test(
          statement
        )
      if (
        (!create && !add) ||
        /\b(?:DROP|TRUNCATE|UPDATE|INSERT|EXECUTE|DO|COPY)\b|\bAS\s+SELECT\b/i.test(
          statement
        )
      )
        throw new Error(
          "Migration requires separate SQL review; destructive or unsupported statements are refused"
        )
    }
  }
}

export function pendingMigrations(migrations, history) {
  const applied = new Map(history.map((row) => [row.name, row.hash]))
  for (const row of history)
    if (
      !migrations.some(
        (item) => item.name === row.name && item.hash === row.hash
      )
    )
      throw new Error(
        "Migration history differs from the image; refusing to continue"
      )
  const pending = migrations.filter((item) => !applied.has(item.name))
  const latest = history
    .map((row) => row.name)
    .sort()
    .at(-1)
  if (latest && pending.some((item) => item.name <= latest))
    throw new Error("Out-of-order migration history; refusing to continue")
  return pending
}

export async function runMigration({
  client,
  migrations,
  database,
  apply,
  migrate: applyMigrations,
  log = console.log,
}) {
  let locked = false
  try {
    const actual = await client.query("SELECT current_database() AS database")
    if (actual.rows[0]?.database !== database)
      throw new Error("Connected database does not match the confirmed target")
    if (apply) {
      await client.query("SET lock_timeout = '10s'")
      await client.query("SET statement_timeout = '5min'")
      await client.query("SET search_path = public")
      await client.query(
        "SELECT pg_advisory_lock(hashtext('pressforge:manual-schema-migration'))"
      )
      locked = true
    }
    const ledger = await client.query(
      "SELECT to_regclass('drizzle.__pressforge_migrations') AS ledger"
    )
    const history = ledger.rows[0]?.ledger
      ? (
          await client.query(
            "SELECT name, hash FROM drizzle.__pressforge_migrations ORDER BY created_at"
          )
        ).rows
      : []
    const pending = pendingMigrations(migrations, history)
    if (!history.length) {
      const existing = await client.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'"
      )
      if (existing.rows.length)
        throw new Error(
          "Refusing to initialise an existing untracked database. Review and baseline its schema separately; no tables were changed"
        )
    }
    for (const item of pending) {
      validateMigrationSql(item.sql)
      log(`Pending: ${item.name} (${item.hash})`)
    }
    if (!apply) {
      log(
        `Preview only: ${pending.length} pending. No schema or data was changed.`
      )
      return
    }
    if (!pending.length) {
      log("Already current. No changes required.")
      return
    }
    await applyMigrations()
    log(
      "Schema migrations completed. No seed, reset or content import was run."
    )
  } finally {
    if (locked)
      await client.query(
        "SELECT pg_advisory_unlock(hashtext('pressforge:manual-schema-migration'))"
      )
  }
}

async function main() {
  const target = migrationTarget(process.env, process.argv.slice(2))
  console.log(`Migration target: ${JSON.stringify(target)}`)
  const migrationsFolder = fileURLToPath(
    new URL("./migrations", import.meta.url)
  )
  const migrations = readMigrationFiles({ migrationsFolder })
  if (!migrations.length) throw new Error("No packaged schema migrations found")
  const client = new Client({
    connectionString: process.env.MIGRATION_DATABASE_URL,
    connectionTimeoutMillis: 10000,
    application_name: "pressforge-manual-migration",
  })
  try {
    await client.connect()
    await runMigration({
      client,
      migrations,
      ...target,
      migrate: () =>
        migrate(drizzle({ client }), {
          migrationsFolder,
          migrationsSchema: "drizzle",
          migrationsTable: "__pressforge_migrations",
        }),
    })
  } finally {
    await client.end()
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    // Do not print connection strings, driver objects or SQL containing credentials.
    const safeCodes = new Set([
      "28P01",
      "3D000",
      "ECONNREFUSED",
      "ENOTFOUND",
      "42P07",
      "55P03",
    ])
    console.error(
      error.code
        ? `Migration failed (${safeCodes.has(error.code) ? error.code : "database error"}). No reset or retry was attempted.`
        : error.message
    )
    process.exitCode = 1
  })
}
