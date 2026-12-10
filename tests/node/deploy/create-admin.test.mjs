import { test } from "node:test"
import assert from "node:assert/strict"
import { verifyPassword } from "better-auth/crypto"
import { createFirstAdmin } from "../../../deploy/create-admin.mjs"
const credentials = {
  email: "owner@example.com",
  name: "Owner",
  password: "test-only-LongPassword-829!",
  confirmation: "test-only-LongPassword-829!",
}
function harness(existing = false) {
  const calls = []
  return {
    calls,
    client: {
      async query(sql, values) {
        calls.push({ sql, values })
        return {
          rows:
            sql.startsWith('SELECT id FROM "user"') && existing
              ? [{ id: "existing" }]
              : [],
        }
      },
    },
  }
}
test("creates the initial account with a Better Auth compatible hash", async () => {
  const h = harness()
  await createFirstAdmin(h.client, credentials)
  const account = h.calls.find((call) =>
    call.sql.startsWith('INSERT INTO "account"')
  )
  assert.equal(
    await verifyPassword({
      hash: account.values[2],
      password: credentials.password,
    }),
    true
  )
  assert.ok(h.calls.some((call) => call.sql === "COMMIT"))
  assert.ok(h.calls.some((call) => call.sql.includes('LOCK TABLE "user"')))
  assert.ok(!JSON.stringify(h.calls).includes(credentials.password))
})
test("refuses an existing account without resetting passwords or elevating users", async () => {
  const h = harness(true)
  await assert.rejects(
    createFirstAdmin(h.client, credentials),
    /already contains accounts/
  )
  assert.ok(h.calls.some((call) => call.sql === "ROLLBACK"))
  assert.ok(
    !h.calls.some((call) =>
      /^(INSERT|UPDATE|DELETE|DROP|TRUNCATE)/.test(call.sql)
    )
  )
})
test("rejects weak, mismatched and invalid credentials before database access", async () => {
  for (const input of [
    { ...credentials, password: "short" },
    { ...credentials, confirmation: "different" },
    { ...credentials, email: "invalid" },
  ]) {
    const h = harness()
    await assert.rejects(createFirstAdmin(h.client, input))
    assert.equal(h.calls.length, 0)
  }
})
test("rolls back if credential account creation fails", async () => {
  const h = harness()
  const query = h.client.query
  h.client.query = async (sql, values) => {
    if (sql.startsWith('INSERT INTO "account"'))
      throw new Error("credential insert failed")
    return query(sql, values)
  }
  await assert.rejects(
    createFirstAdmin(h.client, credentials),
    /credential insert failed/
  )
  assert.ok(h.calls.some((call) => call.sql === "ROLLBACK"))
  assert.ok(!h.calls.some((call) => call.sql === "COMMIT"))
})
