import { test } from "node:test"
import assert from "node:assert/strict"
import { execFile as callbackExecFile } from "node:child_process"
import { promisify } from "node:util"
import { randomBytes } from "node:crypto"
import { mkdtemp, cp, mkdir, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { setTimeout } from "node:timers/promises"
import { Client } from "pg"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { readMigrationFiles } from "drizzle-orm/migrator"
import { runMigration } from "../../../deploy/migrate.mjs"
import { createFirstAdmin } from "../../../deploy/create-admin.mjs"
import { verifyPassword } from "better-auth/crypto"

// Explicitly opt in. Always creates its own local container; never uses DATABASE_URL.
test(
  "empty database migration and repeat preserve content",
  { skip: process.env.TEST_MIGRATION_DOCKER !== "1", timeout: 90000 },
  async () => {
    const execFile = promisify(callbackExecFile)
    const name = `pressforge-migration-test-${randomBytes(6).toString("hex")}`
    const password = randomBytes(24).toString("hex")
    let started = false
    let client
    try {
      await execFile(
        "docker",
        [
          "run",
          "--detach",
          "--rm",
          "--name",
          name,
          "--publish",
          "127.0.0.1::5432",
          "-e",
          "POSTGRES_PASSWORD",
          "-e",
          "POSTGRES_DB=pressforge_migration_test",
          "postgres:17-alpine",
        ],
        { env: { ...process.env, POSTGRES_PASSWORD: password } }
      )
      started = true
      const { stdout } = await execFile("docker", ["port", name, "5432/tcp"])
      const port = Number(stdout.trim().split(":").at(-1))
      for (let attempt = 0; attempt < 30; attempt++) {
        client = new Client({
          host: "127.0.0.1",
          port,
          user: "postgres",
          password,
          database: "pressforge_migration_test",
          connectionTimeoutMillis: 1000,
        })
        try {
          await client.connect()
          break
        } catch (error) {
          await client.end().catch(() => {})
          if (attempt === 29) throw error
          await setTimeout(500)
        }
      }
      const migrationsFolder = "deploy/migrations"
      const migrations = readMigrationFiles({ migrationsFolder })
      const options = {
        client,
        migrations,
        database: "pressforge_migration_test",
        log: () => {},
        migrate: () =>
          migrate(drizzle({ client }), {
            migrationsFolder,
            migrationsSchema: "drizzle",
            migrationsTable: "__pressforge_migrations",
          }),
      }
      await runMigration({ ...options, apply: false })
      assert.equal(
        (
          await client.query(
            "SELECT to_regclass('public.wp_options') AS table_name"
          )
        ).rows[0].table_name,
        null
      )
      await runMigration({ ...options, apply: true })
      const initialAdmin = {
        email: "owner@example.test",
        name: "Owner",
        password: "local-test-only-strong-password-739!",
        confirmation: "local-test-only-strong-password-739!",
      }
      await createFirstAdmin(client, initialAdmin)
      const adminRows = await client.query(
        'SELECT u.role, u.email_verified, a.password FROM "user" u JOIN "account" a ON a.user_id = u.id WHERE u.email=$1 AND a.provider_id=$2',
        [initialAdmin.email, "credential"]
      )
      assert.equal(adminRows.rows[0].role, "admin")
      assert.equal(adminRows.rows[0].email_verified, true)
      assert.equal(
        await verifyPassword({
          hash: adminRows.rows[0].password,
          password: initialAdmin.password,
        }),
        true
      )
      await assert.rejects(
        createFirstAdmin(client, initialAdmin),
        /already contains accounts/
      )
      await client.query(
        "INSERT INTO wp_options (option_name, option_value) VALUES ($1, $2)",
        ["migration_test_sentinel", "preserve me"]
      )
      await runMigration({ ...options, apply: true })
      assert.equal(
        (
          await client.query(
            "SELECT option_value FROM wp_options WHERE option_name=$1",
            ["migration_test_sentinel"]
          )
        ).rows[0].option_value,
        "preserve me"
      )
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS count FROM drizzle.__pressforge_migrations"
          )
        ).rows[0].count,
        migrations.length
      )
      const temporary = await mkdtemp(join(tmpdir(), "pressforge-migration-"))
      try {
        await cp(migrationsFolder, temporary, { recursive: true })
        const failing = join(temporary, "20261208220000_failure_test")
        await mkdir(failing)
        await writeFile(
          join(failing, "migration.sql"),
          "CREATE TABLE migration_rollback_probe(id integer);\n--> statement-breakpoint\nALTER TABLE migration_rollback_probe ADD CONSTRAINT broken FOREIGN KEY (id) REFERENCES nonexistent_table(id);"
        )
        await assert.rejects(
          runMigration({
            ...options,
            migrations: readMigrationFiles({ migrationsFolder: temporary }),
            apply: true,
            migrate: () =>
              migrate(drizzle({ client }), {
                migrationsFolder: temporary,
                migrationsSchema: "drizzle",
                migrationsTable: "__pressforge_migrations",
              }),
          })
        )
        assert.equal(
          (
            await client.query(
              "SELECT to_regclass('public.migration_rollback_probe') AS name"
            )
          ).rows[0].name,
          null
        )
        assert.equal(
          (
            await client.query(
              "SELECT count(*)::int AS count FROM drizzle.__pressforge_migrations"
            )
          ).rows[0].count,
          migrations.length
        )
      } finally {
        await rm(temporary, { recursive: true, force: true })
      }
    } finally {
      await client?.end().catch(() => {})
      if (started) await execFile("docker", ["stop", name])
    }
  }
)
