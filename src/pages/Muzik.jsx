import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import '../style/Muzik.css'
import ChartList from '../components/ChartList'
import StationBrowser from '../components/StationBrowser'
import { CHART_TITLE, CHART_URL, parseChart } from '../charts'
import {
  Logo,
  MoonIcon,
  MuteIcon,
  NextIcon,
  PersonIcon,
  PlayIcon,
  PrevIcon,
  ShareIcon,
  StarIcon,
  StopIcon,
  VolumeHighIcon,
  VolumeLowIcon,
} from '../components/Icons'
import { usePoll } from '../hooks/usePoll'
import {
  MAX_RECONNECT_ATTEMPTS,
  applyAudioSettings,
  applyMediaSession,
  formatCountdown,
  isEditableTarget,
  parseStoredVolume,
  playLiveStream,
  reconnectDelay,
  stopLiveStream,
} from '../playerAudio'
import {
  CATALOG_URL,
  DEFAULT_STATION_ID,
  NETWORK,
  formatClock,
  isStationId,
  mapHistory,
  mapNowPlaying,
  neighborStation,
  parseCatalog,
  resolveStation,
  songsFromPayload,
} from '../radioApi'
import { KEYS, readStored, sanitizeFavorites, toggleFavorite, writeStored } from '../storage'

const POLL_CATALOG = 60_000
const POLL_SONGS = 15_000
const POLL_CHART = 30 * 60_000
const SLEEP_OPTIONS = [15, 30, 60, 90]
const ACTIVE = new Set(['loading', 'playing', 'reconnecting'])
const STATUS_LABEL = {
  idle: 'Tayyor',
  loading: 'Ulanmoqda…',
  playing: 'Efirda',
  reconnecting: 'Qayta ulanmoqda…',
  error: 'Aloqa yo‘q',
}

function initialStationId() {
  const fromUrl = new URLSearchParams(window.location.search).get('station')
  if (isStationId(fromUrl)) return fromUrl
  const stored = readStored(KEYS.station, null)
  return isStationId(stored) ? stored : DEFAULT_STATION_ID
}

function clearTimer(ref) {
  clearTimeout(ref.current)
  ref.current = null
}

export default function Muzik() {
  const catalog = usePoll(CATALOG_URL, parseCatalog, POLL_CATALOG)
  const stations = useMemo(() => catalog.data ?? [], [catalog.data])

  const [stationId, setStationId] = useState(initialStationId)
  const station = useMemo(() => resolveStation(stations, stationId), [stations, stationId])

  const songs = usePoll(station.songsUrl, songsFromPayload, POLL_SONGS)
  const nowPlaying = useMemo(() => (songs.data ? mapNowPlaying(songs.data) : null), [songs.data])
  const history = useMemo(() => (songs.data ? mapHistory(songs.data) : []), [songs.data])

  const chart = usePoll(CHART_URL, parseChart, POLL_CHART)
  const chartTracks = useMemo(() => chart.data ?? [], [chart.data])
  const [panel, setPanel] = useState('chart')
  const [source, setSource] = useState('radio')
  const [chartIndex, setChartIndex] = useState(null)

  const [favorites, setFavorites] = useState(() => sanitizeFavorites(readStored(KEYS.favorites, [])))
  const [volume, setVolume] = useState(() => parseStoredVolume(readStored(KEYS.volume, null)))
  const [muted, setMuted] = useState(false)
  const [status, setStatus] = useState('idle')
  const [sleep, setSleep] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const [toast, setToast] = useState(null)

  const audioRef = useRef(null)
  const wantPlayRef = useRef(false)
  const attemptRef = useRef(0)
  const retryTimerRef = useRef(null)
  const toastTimerRef = useRef(null)
  const streamUrlRef = useRef(station.streamUrl)
  const connectRef = useRef(null)
  const sourceRef = useRef('radio')
  const panelRef = useRef('chart')
  const chartRef = useRef(chartTracks)
  const chartIndexRef = useRef(null)
  const playChartRef = useRef(null)
  const chartSkipsRef = useRef(0)

  useEffect(() => {
    chartRef.current = chartTracks
  }, [chartTracks])

  useEffect(() => {
    panelRef.current = panel
  }, [panel])

  const active = ACTIVE.has(status)
  const playing = status === 'playing'
  const isFavorite = favorites.includes(station.id)

  // ─── Playback ─────────────────────────────────────────────────────────────

  const scheduleReconnect = useCallback(() => {
    if (sourceRef.current !== 'radio' || !wantPlayRef.current || retryTimerRef.current) return
    if (attemptRef.current >= MAX_RECONNECT_ATTEMPTS) {
      setStatus('error')
      return
    }
    const delay = reconnectDelay(attemptRef.current)
    attemptRef.current += 1
    setStatus('reconnecting')
    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null
      connectRef.current?.()
    }, delay)
  }, [])

  const connect = useCallback(() => {
    const audio = audioRef.current
    if (!audio || sourceRef.current !== 'radio' || !wantPlayRef.current) return
    playLiveStream(audio, streamUrlRef.current).catch((err) => {
      if (err?.name === 'AbortError') return
      if (err?.name === 'NotAllowedError') {
        wantPlayRef.current = false
        setStatus('idle')
        return
      }
      scheduleReconnect()
    })
  }, [scheduleReconnect])

  useEffect(() => {
    connectRef.current = connect
  }, [connect])

  const start = useCallback(() => {
    sourceRef.current = 'radio'
    setSource('radio')
    wantPlayRef.current = true
    attemptRef.current = 0
    clearTimer(retryTimerRef)
    connect()
  }, [connect])

  const playChartAt = useCallback((index) => {
    const track = chartRef.current[index]
    if (!track) return
    sourceRef.current = 'chart'
    setSource('chart')
    chartIndexRef.current = index
    setChartIndex(index)
    wantPlayRef.current = true
    attemptRef.current = 0
    clearTimer(retryTimerRef)
    setStatus('loading')
    playLiveStream(audioRef.current, track.preview).catch((err) => {
      if (err?.name === 'AbortError') return
      if (err?.name === 'NotAllowedError') {
        wantPlayRef.current = false
        setStatus('idle')
        return
      }
      setStatus('error')
    })
  }, [])

  useEffect(() => {
    playChartRef.current = playChartAt
  }, [playChartAt])

  const stop = useCallback(() => {
    wantPlayRef.current = false
    attemptRef.current = 0
    clearTimer(retryTimerRef)
    stopLiveStream(audioRef.current)
    setStatus('idle')
  }, [])

  const toggle = useCallback(() => {
    if (active) {
      stop()
      return
    }
    if ((sourceRef.current === 'chart' || panelRef.current === 'chart') && chartRef.current.length) {
      playChartAt(chartIndexRef.current ?? 0)
      return
    }
    start()
  }, [active, start, stop, playChartAt])

  const selectStation = useCallback(
    (id) => {
      const fromChart = sourceRef.current === 'chart'
      sourceRef.current = 'radio'
      setSource('radio')
      if (id === station.id) {
        if (fromChart || !active) start()
        return
      }
      wantPlayRef.current = true
      setStationId(id)
    },
    [station.id, active, start],
  )

  const stepStation = useCallback(
    (direction) => {
      const next = neighborStation(stations, station.id, direction)
      if (next) selectStation(next.id)
    },
    [stations, station.id, selectStation],
  )

  const step = useCallback(
    (direction) => {
      const onChart = sourceRef.current === 'chart' || (panelRef.current === 'chart' && chartRef.current.length)
      if (!onChart) {
        stepStation(direction)
        return
      }
      const current = chartIndexRef.current
      const index = current == null ? (direction > 0 ? 0 : chartRef.current.length - 1) : current + direction
      if (index < 0 || index >= chartRef.current.length) return
      playChartAt(index)
    },
    [stepStation, playChartAt],
  )

  const playChartRow = useCallback(
    (index) => {
      if (sourceRef.current === 'chart' && chartIndexRef.current === index && ACTIVE.has(status)) stop()
      else playChartAt(index)
    },
    [status, stop, playChartAt],
  )

  useEffect(() => {
    streamUrlRef.current = station.streamUrl
    if (sourceRef.current !== 'radio' || !wantPlayRef.current) return
    attemptRef.current = 0
    clearTimer(retryTimerRef)
    connect()
  }, [station.streamUrl, connect])

  useEffect(() => {
    const onOnline = () => {
      if (sourceRef.current === 'radio' && wantPlayRef.current && audioRef.current?.paused) {
        attemptRef.current = 0
        clearTimer(retryTimerRef)
        connectRef.current?.()
      }
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  useEffect(() => {
    const retryTimer = retryTimerRef
    const toastTimer = toastTimerRef
    return () => {
      clearTimer(retryTimer)
      clearTimer(toastTimer)
    }
  }, [])

  // ─── Preferences ──────────────────────────────────────────────────────────

  useEffect(() => {
    applyAudioSettings(audioRef.current, { volume, muted })
  }, [volume, muted])

  useEffect(() => writeStored(KEYS.volume, volume), [volume])
  useEffect(() => writeStored(KEYS.favorites, favorites), [favorites])

  useEffect(() => {
    writeStored(KEYS.station, station.id)
    const url = new URL(window.location.href)
    if (url.searchParams.get('station') !== station.id) {
      url.searchParams.set('station', station.id)
      window.history.replaceState(null, '', url)
    }
  }, [station.id])

  const handleVolumeChange = (e) => {
    const val = parseStoredVolume(e.target.value, volume)
    setVolume(val)
    if (muted && val > 0) setMuted(false)
  }

  const toggleFav = useCallback((id) => setFavorites((list) => toggleFavorite(list, id)), [])

  // ─── Sleep timer ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (!sleep) return
    const timer = setInterval(() => {
      const t = Date.now()
      if (t >= sleep.endsAt) {
        setSleep(null)
        stop()
      } else {
        setNow(t)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [sleep, stop])

  const handleSleepChange = (e) => {
    const minutes = Number(e.target.value)
    const t = Date.now()
    setNow(t)
    setSleep(minutes ? { minutes, endsAt: t + minutes * 60_000 } : null)
  }

  // ─── Share ────────────────────────────────────────────────────────────────

  const showToast = (message) => {
    clearTimeout(toastTimerRef.current)
    setToast(message)
    toastTimerRef.current = setTimeout(() => setToast(null), 2500)
  }

  const share = async () => {
    const url = new URL(window.location.href)
    const current = source === 'chart' ? chartTracks[chartIndex] : null
    const text = current
      ? `${current.rank}. ${current.title} — ${current.artist} (${CHART_TITLE})`
      : nowPlaying
        ? `Hozir ${station.name} efirida: ${nowPlaying.now}`
        : `${station.name} — Tingla'da jonli tinglang`
    if (!current) url.searchParams.set('station', station.id)
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Tingla', text, url: url.href })
        return
      }
      await navigator.clipboard.writeText(`${text}\n${url.href}`)
      showToast('Havola nusxalandi')
    } catch (err) {
      if (err?.name !== 'AbortError') showToast('Ulashib bo‘lmadi')
    }
  }

  // ─── System integration ───────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableTarget(e.target)) return
      if (e.code === 'Space') {
        if (e.target.closest?.('button, a')) return
        e.preventDefault()
        if (!e.repeat) toggle()
      } else if (e.code === 'KeyM') {
        setMuted((m) => !m)
      } else if (e.code === 'KeyN') {
        step(1)
      } else if (e.code === 'KeyP') {
        step(-1)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggle, step])

  const chartTrack = source === 'chart' ? chartTracks[chartIndex] : null

  useEffect(() => {
    document.title = chartTrack
      ? playing
        ? `▶ ${chartTrack.title} · ${chartTrack.artist}`
        : `${chartTrack.title} · Tingla`
      : playing && nowPlaying
        ? `▶ ${nowPlaying.now} · ${station.name}`
        : 'Tingla — jonli radio'
  }, [playing, nowPlaying, station.name, chartTrack])

  useEffect(() => {
    const session = navigator.mediaSession
    if (!session) return
    applyMediaSession(session, {
      title: chartTrack?.title || nowPlaying?.title || station.name,
      artist: chartTrack?.artist || nowPlaying?.artist || station.name,
      album: chartTrack ? `${CHART_TITLE} · Tingla` : `${station.name} · Tingla`,
      image: chartTrack?.artwork || station.image,
      playing,
      MediaMetadataCtor: typeof MediaMetadata !== 'undefined' ? MediaMetadata : undefined,
    })
    const handlers = {
      play: () => {
        if (sourceRef.current === 'chart') playChartRef.current?.(chartIndexRef.current ?? 0)
        else start()
      },
      pause: stop,
      stop,
      nexttrack: () => step(1),
      previoustrack: () => step(-1),
    }
    const register = (handler) => (action) => {
      try {
        session.setActionHandler(action, handler ? handlers[action] : null)
      } catch {
        // Browsers throw for actions they don't support.
      }
    }
    Object.keys(handlers).forEach(register(true))
    return () => Object.keys(handlers).forEach(register(false))
  }, [nowPlaying, station, playing, chartTrack, start, stop, step])

  // ─── Render ───────────────────────────────────────────────────────────────

  const displayVolume = muted ? 0 : volume

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <span className="brand-name">Tingla</span>
            <span className="brand-tag">Jonli radio · reklamasiz</span>
          </div>
        </div>
        <span className={`status-pill status-pill--${status}`}>
          <span className="status-dot" />
          {source === 'chart' && status === 'playing' ? 'Trend' : STATUS_LABEL[status]}
        </span>
      </header>

      <main className="layout">
        <section className="player" aria-label="Pleyer">
          {status === 'reconnecting' && (
            <div className="banner banner--warn" role="status">
              Aloqa uzildi — qayta ulanmoqda…
            </div>
          )}
          {status === 'error' && (
            <div className="banner banner--error" role="alert">
              <span>
                {source === 'chart'
                  ? 'Qo‘shiq parchasi yuklanmadi.'
                  : 'Stream ulanmadi. Internetni tekshiring.'}
              </span>
              <button
                onClick={() => (source === 'chart' ? playChartAt(chartIndex ?? 0) : start())}
                className="retry-btn"
              >
                Qayta urinish
              </button>
            </div>
          )}

          <div className="cover">
            {chartTrack?.artwork ? (
              <img className={`song-cover ${playing ? 'song-cover--live' : ''}`} src={chartTrack.artwork} alt="" />
            ) : (
              <div className={`vinyl-disk ${playing ? 'spinning' : ''}`}>
                <div className="disk-grooves" />
                {station.image ? (
                  <img className="disk-label" src={station.image} alt="" />
                ) : (
                  <div className="disk-center" />
                )}
              </div>
            )}
            {playing && <div className="disk-glow" />}
          </div>

          <div className="station-meta">
            <h1 className="station-title">{chartTrack?.title || station.name}</h1>
            <p className="station-sub">{chartTrack ? chartTrack.artist : station.genres.join(' · ') || NETWORK}</p>
            {chartTrack ? (
              <span className="listener-badge">#{chartTrack.rank} · {CHART_TITLE}</span>
            ) : station.listeners !== null ? (
              <span className="listener-badge">
                <PersonIcon />
                {station.listeners.toLocaleString()} tinglovchi
              </span>
            ) : null}
          </div>

          <div className="now-playing" aria-live="polite">
            <span className="np-label">{chartTrack ? 'Trend qo‘shiq' : 'Hozir efirda'}</span>
            {chartTrack ? (
              <>
                <p className="np-title" title={chartTrack.title}>{chartTrack.title}</p>
                <p className="np-prev"><span>Ijrochi:</span> {chartTrack.artist}</p>
              </>
            ) : nowPlaying ? (
              <>
                <p className="np-title" title={nowPlaying.now}>{nowPlaying.now}</p>
                {nowPlaying.previous && (
                  <p className="np-prev">
                    <span>Oldingisi:</span> {nowPlaying.previous}
                  </p>
                )}
              </>
            ) : songs.loading ? (
              <div className="skeleton sk-line" />
            ) : (
              <p className="np-placeholder">
                Trek ma&apos;lumoti hozircha yo&apos;q
                {songs.error && (
                  <button className="link-btn" onClick={songs.refresh}>Yangilash</button>
                )}
              </p>
            )}
          </div>

          <div className="transport">
            <button className="icon-btn" onClick={() => step(-1)} aria-label={source === 'chart' ? 'Oldingi qo‘shiq' : 'Oldingi stansiya'}>
              <PrevIcon />
            </button>
            <button
              className={`play-btn ${active ? 'play-btn--active' : ''}`}
              onClick={toggle}
              aria-label={active ? 'To‘xtatish' : 'Ijro etish'}
            >
              {status === 'loading' || status === 'reconnecting' ? (
                <span className="spinner" />
              ) : active ? (
                <StopIcon />
              ) : (
                <PlayIcon />
              )}
            </button>
            <button className="icon-btn" onClick={() => step(1)} aria-label={source === 'chart' ? 'Keyingi qo‘shiq' : 'Keyingi stansiya'}>
              <NextIcon />
            </button>
          </div>

          <div className="volume-row">
            <button
              className="icon-btn icon-btn--sm"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
            >
              {muted || volume === 0 ? <MuteIcon /> : volume < 0.5 ? <VolumeLowIcon /> : <VolumeHighIcon />}
            </button>
            <input
              type="range"
              className="volume-slider"
              min={0}
              max={1}
              step={0.01}
              value={displayVolume}
              onChange={handleVolumeChange}
              aria-label="Ovoz darajasi"
              style={{ '--pct': `${displayVolume * 100}%` }}
            />
          </div>

          <div className="tools">
            <button
              className={`tool-btn ${isFavorite ? 'tool-btn--on' : ''}`}
              onClick={() => toggleFav(station.id)}
              aria-pressed={isFavorite}
            >
              <StarIcon filled={isFavorite} />
              {isFavorite ? 'Sevimlida' : 'Sevimli'}
            </button>
            <label className={`tool-btn ${sleep ? 'tool-btn--on' : ''}`}>
              <MoonIcon />
              {sleep ? formatCountdown(sleep.endsAt - now) : 'Uyqu'}
              <select
                className="tool-select"
                value={sleep?.minutes ?? 0}
                onChange={handleSleepChange}
                aria-label="Uyqu taymeri"
              >
                <option value={0}>O‘chiq</option>
                {SLEEP_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m} daqiqadan keyin</option>
                ))}
              </select>
            </label>
            <button className="tool-btn" onClick={share}>
              <ShareIcon />
              Ulashish
            </button>
          </div>

          <audio
            ref={audioRef}
            preload="none"
            onLoadStart={() => {
              if (wantPlayRef.current) setStatus((s) => (s === 'reconnecting' ? s : 'loading'))
            }}
            onWaiting={() => {
              if (wantPlayRef.current) setStatus('loading')
            }}
            onPlaying={() => {
              attemptRef.current = 0
              chartSkipsRef.current = 0
              setStatus('playing')
            }}
            onPause={() => {
              if (!wantPlayRef.current) setStatus('idle')
            }}
            onError={() => {
              if (sourceRef.current !== 'chart') {
                scheduleReconnect()
                return
              }
              chartSkipsRef.current += 1
              if (chartSkipsRef.current > 3) {
                wantPlayRef.current = false
                setStatus('error')
                return
              }
              playChartRef.current?.((chartIndexRef.current ?? 0) + 1)
            }}
            onEnded={() => {
              if (sourceRef.current !== 'chart') {
                scheduleReconnect()
                return
              }
              const next = (chartIndexRef.current ?? 0) + 1
              if (next >= chartRef.current.length) stop()
              else playChartRef.current?.(next)
            }}
          />

          {!chartTrack && history.length > 1 && (
            <div className="history">
              <h2 className="section-heading">So&apos;nggi treklar</h2>
              <ol className="history-list">
                {history.slice(0, 10).map((item, i) => (
                  <li key={`${item.date}-${i}`} className={`history-item ${i === 0 ? 'history-item--live' : ''}`}>
                    <span className="track-time">{i === 0 ? 'Efirda' : formatClock(item.date)}</span>
                    <span className="track-name">{item.title}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <section className="browser" aria-label="Katalog">
          <div className="tabs panel-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={panel === 'chart'}
              className={`tab ${panel === 'chart' ? 'tab--active' : ''}`}
              onClick={() => setPanel('chart')}
            >
              Trend <span className="tab-count">{chartTracks.length || '—'}</span>
            </button>
            <button
              role="tab"
              aria-selected={panel === 'stations'}
              className={`tab ${panel === 'stations' ? 'tab--active' : ''}`}
              onClick={() => setPanel('stations')}
            >
              Stansiyalar <span className="tab-count">{stations.length || '—'}</span>
            </button>
          </div>
          {panel === 'chart' ? (
            <ChartList
              tracks={chartTracks}
              loading={chart.loading}
              error={chart.error}
              onRetry={chart.refresh}
              currentId={chartTrack?.id}
              playing={playing}
              onPlay={playChartRow}
            />
          ) : (
            <StationBrowser
              embedded
              stations={stations}
              currentId={station.id}
              playing={playing && source === 'radio'}
              favorites={favorites}
              loading={catalog.loading}
              error={catalog.error}
              onRetry={catalog.refresh}
              onSelect={(id) => {
                setPanel('stations')
                selectStation(id)
              }}
              onToggleFavorite={toggleFav}
            />
          )}
        </section>
      </main>

      <footer className="footer">
        <span className="kbd-hint">
          <kbd>Space</kbd> ijro · <kbd>M</kbd> ovoz · <kbd>N</kbd>/<kbd>P</kbd> stansiya
        </span>
        <span>
          Musiqa: <a href="https://somafm.com" target="_blank" rel="noreferrer">SomaFM</a> — tinglovchilar
          qo‘llab-quvvatlaydigan reklamasiz radio
        </span>
      </footer>

      {toast && (
        <div className="toast" role="status">{toast}</div>
      )}
    </div>
  )
}
