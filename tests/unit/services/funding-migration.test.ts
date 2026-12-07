import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  connect: vi.fn(),
  end: vi.fn(),
}))
vi.mock("pg", () => ({
  Client: class {
    query = mocks.query
    connect = mocks.connect
    end = mocks.end
  },
}))
vi.mock("dotenv/config", () => ({}))
const originalArgs = process.argv
beforeEach(() => {
  vi.resetModules()
  vi.stubEnv("DATABASE_URL", "postgres://test:test@localhost/funding_test")
  mocks.query.mockReset().mockImplementation(async (sql: string) => {
    if (sql.includes("FROM cms_languages"))
      return {
        rows: [
          { code: "en", is_default: true },
          { code: "ar", is_default: false },
        ],
      }
    if (sql.includes('FROM "user"')) return { rows: [{ id: "admin-test" }] }
    if (sql.startsWith("INSERT INTO wp_posts")) return { rows: [{ id: "123" }] }
    return { rows: [] }
  })
  process.argv = ["node", "migration"]
})
afterEach(() => {
  process.argv = originalArgs
  vi.unstubAllEnvs()
})
describe("additive funding migration", () => {
  it("defaults to a dry run without content writes", async () => {
    await import("@/scripts/migrate-funding-pages")
    expect(
      mocks.query.mock.calls.some(([sql]) => sql.startsWith("INSERT"))
    ).toBe(false)
    expect(mocks.query).toHaveBeenCalledWith("ROLLBACK")
  })
  it("creates published, language-linked CMS pages only for a confirmed target", async () => {
    process.argv.push(
      "--apply",
      "--expect-host",
      "localhost",
      "--expect-database",
      "funding_test"
    )
    await import("@/scripts/migrate-funding-pages")
    const inserts = mocks.query.mock.calls.filter(([sql]) =>
      sql.startsWith("INSERT INTO wp_posts")
    )
    expect(inserts).toHaveLength(4)
    expect(inserts[0][1]).toEqual(
      expect.arrayContaining(["page", "publish", "support"])
    )
    expect(
      mocks.query.mock.calls.filter(([sql]) =>
        sql.startsWith("INSERT INTO cms_post_translations")
      )
    ).toHaveLength(4)
    expect(mocks.query).toHaveBeenCalledWith("COMMIT")
  })
  it("preserves existing pages, including drafts and trashed content", async () => {
    const original = mocks.query.getMockImplementation()!
    mocks.query.mockImplementation(async (sql: string, ...args: unknown[]) =>
      sql.startsWith('SELECT p."ID"')
        ? { rows: [{ ID: "existing" }] }
        : original(sql, ...args)
    )
    process.argv.push(
      "--apply",
      "--expect-host",
      "localhost",
      "--expect-database",
      "funding_test"
    )
    await import("@/scripts/migrate-funding-pages")
    expect(
      mocks.query.mock.calls.some(([sql]) => sql.startsWith("INSERT"))
    ).toBe(false)
    expect(
      mocks.query.mock.calls.some(
        ([sql]) => sql.startsWith("UPDATE") || sql.startsWith("DELETE")
      )
    ).toBe(false)
  })
  it("refuses an unconfirmed database before connecting", async () => {
    mocks.connect.mockClear()
    process.argv.push(
      "--apply",
      "--expect-host",
      "wrong",
      "--expect-database",
      "funding_test"
    )
    await expect(import("@/scripts/migrate-funding-pages")).rejects.toThrow(
      "confirmed host"
    )
    expect(mocks.connect).not.toHaveBeenCalled()
  })
})
