export const MAX_RECONNECT_ATTEMPTS = 5

export function parseStoredVolume(saved, fallback = 0.8) {
  const n = parseFloat(saved)
  if (!Number.isFinite(n)) return fallback
  return Math.min(1, Math.max(0, n))
}

export function applyAudioSettings(audio, { volume, muted }) {
  if (!audio) return false
  audio.volume = volume
  audio.muted = muted
  return true
}

// Assigning src always restarts the load, so a resumed live stream never plays stale buffer.
export function playLiveStream(audio, url) {
  if (!audio) return Promise.reject(new Error('No audio element'))
  audio.src = url
  return audio.play()
}

// Dropping src closes the HTTP connection; pause() alone keeps downloading the live stream.
export function stopLiveStream(audio) {
  if (!audio) return
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}

export function reconnectDelay(attempt, base = 1000, max = 15_000) {
  return Math.min(max, base * 2 ** attempt)
}

export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function isEditableTarget(target) {
  if (!target) return false
  if (target.isContentEditable) return true
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export function applyMediaSession(session, { title, artist, album, image, playing, MediaMetadataCtor }) {
  if (!session) return false
  const meta = {
    title: title || 'Tingla',
    artist: artist || 'Tingla',
    album: album || 'Jonli radio',
    artwork: image ? [{ src: image, sizes: '256x256', type: 'image/png' }] : [],
  }
  session.metadata = MediaMetadataCtor ? new MediaMetadataCtor(meta) : meta
  session.playbackState = playing ? 'playing' : 'paused'
  return true
}
