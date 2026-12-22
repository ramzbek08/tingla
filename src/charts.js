export const CHART_URL = 'https://itunes.apple.com/uz/rss/topsongs/limit=100/json'
export const CHART_TITLE = 'O‘zbekiston Top'

function text(node) {
  return typeof node?.label === 'string' ? node.label.trim() : ''
}

function artwork(entry, size) {
  const images = Array.isArray(entry['im:image']) ? entry['im:image'] : []
  const url = text(images.at(-1))
  return url.replace(/\d+x\d+bb/, `${size}x${size}bb`)
}

function previewUrl(entry) {
  const links = Array.isArray(entry.link) ? entry.link : []
  const audio = links.find((link) => String(link.attributes?.type || '').includes('audio'))
  return audio?.attributes?.href || ''
}

// Apple publishes at most 100 songs. Every entry that has a title and an official preview is kept.
export function parseChart(data) {
  const entries = Array.isArray(data?.feed?.entry) ? data.feed.entry : []
  const tracks = []
  for (const entry of entries) {
    const title = text(entry['im:name'])
    const preview = previewUrl(entry)
    if (!title || !preview) continue
    tracks.push({
      rank: tracks.length + 1,
      id: entry.id?.attributes?.['im:id'] || preview,
      title,
      artist: text(entry['im:artist']),
      artwork: artwork(entry, 400),
      thumb: artwork(entry, 120),
      preview,
    })
  }
  return tracks
}
