const SOMA = 'https://somafm.com'

export const NETWORK = 'SomaFM'
export const DEFAULT_STATION_ID = 'groovesalad'
export const CATALOG_URL = `${SOMA}/channels.json`

export const streamUrlFor = (id) => `https://ice4.somafm.com/${id}-128-mp3`
export const songsUrlFor = (id) => `${SOMA}/songs/${id}.json`

const STATION_ID = /^[a-z0-9]+$/

export function isStationId(value) {
  return typeof value === 'string' && STATION_ID.test(value)
}

function toCount(value) {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null
}

export function stationFromChannel(channel) {
  if (!channel || !isStationId(channel.id)) return null
  const name = typeof channel.title === 'string' ? channel.title.trim() : ''
  return {
    id: channel.id,
    name: name || channel.id,
    description: typeof channel.description === 'string' ? channel.description.trim() : '',
    genres:
      typeof channel.genre === 'string'
        ? channel.genre.split('|').map((g) => g.trim()).filter(Boolean)
        : [],
    image: channel.largeimage || channel.image || '',
    listeners: toCount(channel.listeners),
    streamUrl: streamUrlFor(channel.id),
    songsUrl: songsUrlFor(channel.id),
  }
}

export function parseCatalog(data) {
  const channels = Array.isArray(data?.channels) ? data.channels : []
  return channels
    .map(stationFromChannel)
    .filter(Boolean)
    .sort((a, b) => (b.listeners ?? 0) - (a.listeners ?? 0))
}

export function resolveStation(catalog, id) {
  if (!catalog.length) return stationFromChannel({ id: isStationId(id) ? id : DEFAULT_STATION_ID })
  return (
    catalog.find((s) => s.id === id) ??
    catalog.find((s) => s.id === DEFAULT_STATION_ID) ??
    catalog[0]
  )
}

export function topGenres(stations, limit = 8) {
  const counts = new Map()
  for (const station of stations) {
    for (const genre of station.genres) counts.set(genre, (counts.get(genre) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([genre]) => genre)
}

export function filterStations(stations, { query = '', genre = null, favorites = null } = {}) {
  const q = query.trim().toLowerCase()
  return stations.filter((s) => {
    if (favorites && !favorites.includes(s.id)) return false
    if (genre && !s.genres.includes(genre)) return false
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.genres.some((g) => g.toLowerCase().includes(q))
    )
  })
}

export function neighborStation(stations, id, step) {
  if (!stations.length) return null
  const index = stations.findIndex((s) => s.id === id)
  if (index === -1) return stations[0]
  return stations[(index + step + stations.length) % stations.length]
}

export function formatTrack(song) {
  if (!song) return ''
  const artist = typeof song.artist === 'string' ? song.artist.trim() : ''
  const title = typeof song.title === 'string' ? song.title.trim() : ''
  if (artist && title) return `${artist} — ${title}`
  return title || artist
}

export function songsFromPayload(data) {
  if (!data || !Array.isArray(data.songs)) return []
  return data.songs
}

// SomaFM lists songs newest first: [0] is on air, [1] is the one before it.
export function mapNowPlaying(songs) {
  const [current, before] = songs
  const now = formatTrack(current)
  if (!now) return null
  return {
    now,
    previous: formatTrack(before) || null,
    artist: current.artist || '',
    title: current.title || now,
  }
}

export function formatClock(unixSeconds, locale = 'uz-UZ') {
  if (!unixSeconds) return ''
  return new Date(unixSeconds * 1000).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

export function mapHistory(songs) {
  return songs
    .map((song) => ({ title: formatTrack(song), date: Number(song?.date) || null }))
    .filter((item) => item.title)
}
