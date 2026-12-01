import type { MetadataRoute } from "next"
import {
  listPublicPodcastEpisodes,
  listPublicPodcastShows,
} from "./podcast-public.service"

/** Reuse the public readers so drafts, invalid metadata and unplayable episodes stay excluded. */
export async function podcastSitemapEntries(site: {
  base: string
  defaultLocale: string
  languages: Array<{ code: string }>
}): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = []
  for (const language of site.languages) {
    const directory = `${site.base}${language.code === site.defaultLocale ? "" : `/${encodeURIComponent(language.code)}`}/podcasts`
    entries.push({ url: directory })
    let showPage = 1
    let showPages = 1
    do {
      const shows = await listPublicPodcastShows(language.code, showPage)
      showPages = shows.totalPages
      for (const show of shows.items) {
        const url = `${directory}/${encodeURIComponent(show.slug)}`
        entries.push({ url })
        let episodePage = 1
        let episodePages = 1
        do {
          const episodes = await listPublicPodcastEpisodes(
            show.id,
            language.code,
            episodePage
          )
          episodePages = episodes.totalPages
          for (const episode of episodes.items)
            entries.push({
              url: `${url}/${encodeURIComponent(episode.slug)}`,
              // Public readers expose the actual publication date; don't invent a modification date.
            })
          episodePage++
        } while (episodePage <= episodePages)
      }
      showPage++
    } while (showPage <= showPages)
  }
  return entries
}
