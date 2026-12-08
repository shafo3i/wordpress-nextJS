import { test } from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { runInNewContext } from "node:vm"
const require = createRequire(import.meta.url)
const yaml = createRequire(require.resolve("eslint"))("js-yaml")
const workflow = yaml.load(
  await readFile(".github/workflows/ci-cd.yml", "utf8")
)
const evaluate = (expression, context) =>
  runInNewContext(expression.replace(/^\$\{\{\s*|\s*\}\}$/g, ""), context)

test("staging compose removes the shared production PgBouncer service alias", async () => {
  const production = yaml.load(await readFile("compose.ghcr.yaml", "utf8"))
  const staging = yaml.load(await readFile("compose.staging.ghcr.yaml", "utf8"))
  assert.ok(production.services.pgbouncer)
  assert.ok(!staging.services.pgbouncer)
  assert.ok(staging.services["pgbouncer-staging"])
  assert.deepEqual(
    staging.services["pgbouncer-staging"],
    production.services.pgbouncer
  )
  assert.ok(staging.services.app.image.endsWith(":staging}"))
  assert.deepEqual(staging.services.app.depends_on, {
    "pgbouncer-staging": { condition: "service_healthy" },
  })
  assert.deepEqual(staging.volumes, production.volumes)
  assert.deepEqual(
    staging.services.app.volumes,
    production.services.app.volumes
  )
  assert.equal(
    staging.services.app.environment.REDIS_URL,
    production.services.app.environment.REDIS_URL
  )
})

test("pushes and PRs on both maintained branches run checks", () => {
  assert.deepEqual(workflow.on.push.branches, ["main", "staging"])
  assert.deepEqual(workflow.on.pull_request.branches, ["main", "staging"])
  for (const job of ["image", "deploy"]) {
    for (const branch of ["main", "staging"]) {
      assert.equal(
        evaluate(workflow.jobs[job].if, {
          github: { event_name: "push", ref: `refs/heads/${branch}` },
        }),
        true
      )
      assert.equal(
        evaluate(workflow.jobs[job].if, {
          github: { event_name: "pull_request", ref: `refs/heads/${branch}` },
        }),
        false
      )
    }
    assert.equal(
      evaluate(workflow.jobs[job].if, {
        github: { event_name: "push", ref: "refs/heads/other" },
      }),
      false
    )
  }
})
test("staging never falls back to production URLs or credentials", () => {
  assert.equal(
    evaluate(workflow.jobs.deploy.environment, {
      github: { ref: "refs/heads/staging" },
    }),
    "staging"
  )
  assert.equal(
    evaluate(workflow.jobs.deploy.environment, {
      github: { ref: "refs/heads/main" },
    }),
    "production"
  )
  const vars = {
    NEXT_PUBLIC_APP_URL: "https://production.test",
    STAGING_NEXT_PUBLIC_APP_URL: "https://staging.test",
  }
  const secrets = {
    COOLIFY_WEBHOOK: "https://production.test/deploy",
    COOLIFY_TOKEN: "production-token",
    STAGING_COOLIFY_WEBHOOK: "https://staging.test/deploy",
    STAGING_COOLIFY_TOKEN: "staging-token",
  }
  const url = workflow.jobs.image.steps.find((step) => step.id === "release")
    .env.PUBLIC_URL
  const env = workflow.jobs.deploy.steps[0].env
  const github = { ref: "refs/heads/staging" }
  assert.equal(
    evaluate(url, { github, vars }),
    vars.STAGING_NEXT_PUBLIC_APP_URL
  )
  assert.equal(
    evaluate(url, {
      github,
      vars: { NEXT_PUBLIC_APP_URL: vars.NEXT_PUBLIC_APP_URL },
    }),
    ""
  )
  assert.equal(
    evaluate(env.COOLIFY_WEBHOOK, { github, secrets }),
    secrets.STAGING_COOLIFY_WEBHOOK
  )
  assert.equal(
    evaluate(env.COOLIFY_TOKEN, { github, secrets }),
    secrets.STAGING_COOLIFY_TOKEN
  )
  assert.equal(
    evaluate(env.COOLIFY_WEBHOOK, {
      github,
      secrets: { COOLIFY_WEBHOOK: secrets.COOLIFY_WEBHOOK },
    }),
    ""
  )
  github.ref = "refs/heads/main"
  assert.equal(evaluate(url, { github, vars }), vars.NEXT_PUBLIC_APP_URL)
  assert.equal(
    evaluate(env.COOLIFY_WEBHOOK, { github, secrets }),
    secrets.COOLIFY_WEBHOOK
  )
})
test("image verification precedes deployment and no database migration is invoked", () => {
  assert.equal(workflow.jobs.image.needs, "checks")
  assert.equal(workflow.jobs.deploy.needs, "image")
  const build = workflow.jobs.image.steps.find((step) =>
    step.uses?.startsWith("docker/build-push-action")
  )
  assert.ok(build.with.tags.includes("steps.release.outputs.tag"))
  assert.ok(!build.with.tags.includes(":latest"))
  assert.ok(
    workflow.jobs.image.steps.at(-1).run.includes("/app/deploy/migrate.mjs")
  )
  for (const job of Object.values(workflow.jobs))
    for (const step of job.steps)
      assert.ok(
        !/node deploy\/migrate\.mjs|pnpm db:migrate/.test(step.run || "")
      )
})
