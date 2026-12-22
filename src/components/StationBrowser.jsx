import { useMemo, useState } from 'react'
import { filterStations, topGenres } from '../radioApi'
import { PersonIcon, SearchIcon, StarIcon } from './Icons'

export default function StationBrowser({
  stations,
  currentId,
  playing,
  favorites,
  loading,
  error,
  onRetry,
  onSelect,
  onToggleFavorite,
  embedded = false,
}) {
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState(null)
  const [tab, setTab] = useState('all')

  const genres = useMemo(() => topGenres(stations), [stations])
  const visible = useMemo(
    () =>
      filterStations(stations, {
        query,
        genre,
        favorites: tab === 'favorites' ? favorites : null,
      }),
    [stations, query, genre, tab, favorites],
  )

  return (
    <section className={embedded ? 'browser-embedded' : 'browser'} aria-label="Stansiyalar">
      <div className="browser-head">
        <div className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === 'all'}
            className={`tab ${tab === 'all' ? 'tab--active' : ''}`}
            onClick={() => setTab('all')}
          >
            Barchasi <span className="tab-count">{stations.length}</span>
          </button>
          <button
            role="tab"
            aria-selected={tab === 'favorites'}
            className={`tab ${tab === 'favorites' ? 'tab--active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            Sevimlilar <span className="tab-count">{favorites.length}</span>
          </button>
        </div>

        <label className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder="Stansiya yoki janr qidirish"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        {genres.length > 0 && (
          <div className="chips">
            <button className={`chip ${genre === null ? 'chip--active' : ''}`} onClick={() => setGenre(null)}>
              Hammasi
            </button>
            {genres.map((g) => (
              <button
                key={g}
                className={`chip ${genre === g ? 'chip--active' : ''}`}
                onClick={() => setGenre(genre === g ? null : g)}
              >
                {g}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && !stations.length ? (
        <div className="empty">
          <p>Stansiyalar ro&apos;yxati yuklanmadi.</p>
          <button className="ghost-btn" onClick={onRetry}>Qayta urinish</button>
        </div>
      ) : loading ? (
        <ul className="station-list">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="skeleton sk-station" />
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p>
            {tab === 'favorites' && !favorites.length
              ? 'Hali sevimli stansiya yo‘q. Yulduzchani bosib qo‘shing.'
              : 'Hech narsa topilmadi.'}
          </p>
        </div>
      ) : (
        <ul className="station-list">
          {visible.map((station) => {
            const active = station.id === currentId
            const favorite = favorites.includes(station.id)
            return (
              <li key={station.id} className={`station ${active ? 'station--active' : ''}`}>
                <button className="station-main" onClick={() => onSelect(station.id)} aria-current={active ? 'true' : undefined}>
                  {station.image ? (
                    <img className="station-art" src={station.image} alt="" loading="lazy" />
                  ) : (
                    <span className="station-art station-art--empty" />
                  )}
                  <span className="station-text">
                    <span className="station-name">{station.name}</span>
                    <span className="station-desc">{station.description || station.genres.join(', ')}</span>
                  </span>
                  {active && playing ? (
                    <span className="active-eq" aria-label="Efirda"><span /><span /><span /></span>
                  ) : station.listeners !== null ? (
                    <span className="station-listeners">
                      <PersonIcon />
                      {station.listeners.toLocaleString()}
                    </span>
                  ) : null}
                </button>
                <button
                  className={`fav-btn ${favorite ? 'fav-btn--on' : ''}`}
                  onClick={() => onToggleFavorite(station.id)}
                  aria-pressed={favorite}
                  aria-label={favorite ? 'Sevimlilardan olib tashlash' : 'Sevimlilarga qo‘shish'}
                >
                  <StarIcon filled={favorite} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
