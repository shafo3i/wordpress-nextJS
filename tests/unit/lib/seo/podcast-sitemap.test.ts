import { describe, expect, it, vi } from "vitest"
const { shows, episodes } = vi.hoisted(() => ({
  shows: vi.fn(),
  episodes: vi.fn(),
}))
vi.mock("@/services/podcast-public.service", () => ({
  listPublicPodcastShows: shows,
  listPublicPodcastEpisodes: episodes,
}))
import { podcastSitemapEntries } from "@/services/podcast-sitemap.service"
describe("podcast sitemap", () => {
  it("includes directories and all pages of public shows and playable episodes", async () => {
    shows.mockImplementation(async (_locale, page) => ({
      items: [{ id: String(page), slug: `show-${page}` }],
      totalPages: 2,
    }))
    episodes.mockImplementation(async (_id, _locale, page) => ({
      items:
        page === 1 ? [{ slug: "episode", date: "2026-12-01T10:00:00Z" }] : [],
      totalPages: 2,
    }))
    const entries = await podcastSitemapEntries({
      base: "https://news.example",
      defaultLocale: "ar",
      languages: [{ code: "ar" }, { code: "en" }],
    })
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://news.example/podcasts",
      "https://news.example/podcasts/show-1",
      "https://news.example/podcasts/show-1/episode",
      "https://news.example/podcasts/show-2",
      "https://news.example/podcasts/show-2/episode",
      "https://news.example/en/podcasts",
      "https://news.example/en/podcasts/show-1",
      "https://news.example/en/podcasts/show-1/episode",
      "https://news.example/en/podcasts/show-2",
      "https://news.example/en/podcasts/show-2/episode",
    ])
    expect(episodes).toHaveBeenCalledWith("2", "en", 2)
    expect(entries[0].alternates?.languages).toBeUndefined()
  })
})
