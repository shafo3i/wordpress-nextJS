import { randomUUID } from "node:crypto"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { createInterface } from "node:readline/promises"
import { Writable } from "node:stream"
import { Client } from "pg"
import { z } from "zod"
import { hashPassword } from "better-auth/crypto"
import { migrationTarget } from "./migrate.mjs"

const credentialsSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
    password: z.string().min(16).max(128),
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, {
    message: "Passwords must match",
  })

export async function createFirstAdmin(client, input) {
  const credentials = credentialsSchema.parse(input)
  const passwordHash = await hashPassword(credentials.password)
  await client.query("BEGIN")
  try {
    await client.query("SET LOCAL lock_timeout = '10s'")
    await client.query("SET LOCAL search_path = public")
    // Block concurrent public signup while checking the empty installation.
    await client.query('LOCK TABLE "user" IN SHARE ROW EXCLUSIVE MODE')
    const existing = await client.query('SELECT id FROM "user" LIMIT 1')
    if (existing.rows.length)
      throw new Error(
        "This database already contains accounts. First-administrator setup is refused; no accounts were changed"
      )
    const id = randomUUID()
    await client.query(
      'INSERT INTO "user" (id, name, email, email_verified, role, created_at, updated_at) VALUES ($1, $2, $3, true, $4, now(), now())',
      [id, credentials.name, credentials.email, "admin"]
    )
    await client.query(
      'INSERT INTO "account" (id, user_id, account_id, provider_id, password, created_at, updated_at) VALUES ($1, $2, $2, $4, $3, now(), now())',
      [randomUUID(), id, passwordHash, "credential"]
    )
    await client.query("COMMIT")
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  }
}

async function prompt(label, hidden = false) {
  const output = hidden
    ? new Writable({
        write(_chunk, _encoding, callback) {
          callback()
        },
      })
    : process.stdout
  const reader = createInterface({
    input: process.stdin,
    output,
    terminal: true,
  })
  try {
    if (hidden) process.stdout.write(label)
    return await reader.question(hidden ? "" : label)
  } finally {
    reader.close()
    if (hidden) process.stdout.write("\n")
  }
}
async function main() {
  const target = migrationTarget(process.env, process.argv.slice(2))
  if (!target.apply)
    throw new Error(
      "First-admin setup requires --apply --expect-host HOST --expect-database DATABASE"
    )
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new Error(
      "Use an interactive terminal; credentials are never accepted as command arguments"
    )
  console.log(`First-administrator target: ${JSON.stringify(target)}`)
  console.log(
    "For a new installation with no users only. This will not reset or promote existing accounts."
  )
  const input = {
    name: await prompt("Your name: "),
    email: await prompt("Your email: "),
    password: await prompt("Password (16–128 characters, hidden): ", true),
    confirmation: await prompt("Repeat password (hidden): ", true),
  }
  credentialsSchema.parse(input)
  const client = new Client({
    connectionString: process.env.MIGRATION_DATABASE_URL,
    connectionTimeoutMillis: 10000,
    application_name: "pressforge-first-admin",
  })
  try {
    await client.connect()
    const actual = await client.query("SELECT current_database() AS database")
    if (actual.rows[0]?.database !== target.database)
      throw new Error("Connected database differs from confirmed target")
    await createFirstAdmin(client, input)
    console.log(
      "First administrator created. Sign in at your site's /cms-login page. Configure email and MFA after signing in."
    )
  } finally {
    input.password = ""
    input.confirmation = ""
    await client.end()
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((error) => {
    console.error(
      error instanceof z.ZodError
        ? "Check your name, email and matching password (16–128 characters)."
        : error.code
          ? "Database setup failed. Check migrations and connection settings; no reset was attempted."
          : error.message
    )
    process.exitCode = 1
  })
