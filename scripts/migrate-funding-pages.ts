import "dotenv/config"
import { Client } from "pg"
import { readFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import { fundingPageContent } from "../lib/funding-page-migration"
import { fundingEmailSchema } from "../lib/funding-contact"

// Explicit, additive migration. Never called by a page request or fresh install.
const args = process.argv.slice(2)
const target = new URL(process.env.DATABASE_URL || "")
const argument = (key: string) => args[args.indexOf(key) + 1]
const apply = args.includes("--apply")
if (
  apply &&
  (argument("--expect-host") !== target.hostname ||
    argument("--expect-database") !==
      decodeURIComponent(target.pathname.slice(1)))
) {
  throw new Error(
    "Migration target does not match the confirmed host and database"
  )
}
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10_000,
})
try {
  await client.connect()
  await client.query("BEGIN")
  await client.query("SET LOCAL lock_timeout = '10s'")
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtext('pressforge:funding-pages'))"
  )
  const languages = await client.query(
    "SELECT code, is_default FROM cms_languages WHERE is_active = true ORDER BY display_order, code"
  )
  const options = await client.query(
    "SELECT option_name, option_value FROM wp_options WHERE option_name = ANY($1::text[])",
    [["sponsorship_contact_email", "siteurl"]]
  )
  const settings = Object.fromEntries(
    options.rows.map((row) => [row.option_name, row.option_value])
  )
  // Preserve the previous test fallback only for this existing site's migration.
  const email = fundingEmailSchema.parse(
    settings.sponsorship_contact_email ?? "shafei@hookbase.dev"
  )
  const admin = await client.query(
    'SELECT id FROM "user" WHERE role = $1 ORDER BY id LIMIT 1',
    ["admin"]
  )
  if (!admin.rows.length)
    throw new Error("An administrator is required as page author")
  for (const kind of ["support", "sponsor"] as const) {
    const linked = await client.query(
      'SELECT t.translation_group_id FROM cms_post_translations t JOIN wp_posts p ON p."ID" = t.post_id WHERE p.post_type = $1 AND p.post_name = $2 ORDER BY t.id LIMIT 1',
      ["page", kind]
    )
    const group = linked.rows[0]?.translation_group_id || randomUUID()
    for (const language of languages.rows) {
      let dict: Record<string, string>
      try {
        dict = JSON.parse(
          await readFile(
            new URL(
              `../templates/language/${language.code}.json`,
              import.meta.url
            ),
            "utf8"
          )
        )
      } catch {
        throw new Error(
          `No migration wording for language ${language.code}; no pages were created`
        )
      }
      const overrides = await client.query(
        "SELECT key, value FROM cms_translations WHERE language_code = $1 AND key LIKE 'site.funding.%'",
        [language.code]
      )
      Object.assign(
        dict,
        Object.fromEntries(overrides.rows.map((row) => [row.key, row.value]))
      )
      const existing = await client.query(
        'SELECT p."ID" FROM wp_posts p LEFT JOIN cms_post_translations t ON t.post_id = p."ID" WHERE p.post_type = $1 AND p.post_name = $2 AND (t.language_code = $3 OR (t.post_id IS NULL AND $4::boolean))',
        ["page", kind, language.code, language.is_default]
      )
      if (existing.rows.length) {
        console.log(`Preserved existing ${language.code}/${kind}`)
        continue
      }
      const basePath = language.is_default ? "" : `/${language.code}`
      const page = fundingPageContent(kind, dict, email, basePath)
      console.log(
        `${apply ? "Creating" : "Would create"} ${language.code}/${kind}`
      )
      if (!apply) continue
      const inserted = await client.query(
        'INSERT INTO wp_posts (post_author, post_type, post_status, post_name, post_title, post_excerpt, post_content, comment_status, ping_status, guid) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9) RETURNING "ID"::text AS id',
        [
          admin.rows[0].id,
          "page",
          "publish",
          kind,
          page.title,
          page.excerpt,
          page.content,
          "closed",
          `${(settings.siteurl || "").replace(/\/$/, "")}${basePath}/${kind}`,
        ]
      )
      await client.query(
        "INSERT INTO cms_post_translations (post_id, language_code, translation_group_id) VALUES ($1, $2, $3)",
        [inserted.rows[0].id, language.code, group]
      )
    }
  }
  await client.query(apply ? "COMMIT" : "ROLLBACK")
  console.log(
    apply
      ? "Migration complete. Edit these pages through Pages or Studio."
      : "Dry run only. Use --apply --expect-host HOST --expect-database NAME to create the pages."
  )
} catch (error) {
  await client.query("ROLLBACK").catch(() => {})
  throw error
} finally {
  await client.end()
}
