export const KEYS = {
  volume: 'rs_volume',
  station: 'tingla_station',
  favorites: 'tingla_favorites',
}

export function readStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or full storage: preferences just won't persist.
  }
}

export function toggleFavorite(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

export function sanitizeFavorites(value) {
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
}
