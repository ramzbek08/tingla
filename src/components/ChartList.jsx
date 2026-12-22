export default function ChartList({ tracks, loading, error, onRetry, currentId, playing, onPlay }) {
  if (error && !tracks.length) {
    return (
      <div className="empty">
        <p>Trend ro‘yxati yuklanmadi.</p>
        <button className="ghost-btn" onClick={onRetry}>Qayta urinish</button>
      </div>
    )
  }

  if (loading) {
    return (
      <ul className="chart-list">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="skeleton sk-station" />
        ))}
      </ul>
    )
  }

  return (
    <>
      <p className="chart-note">
        Apple Music chartidagi barcha {tracks.length} ta qo‘shiq. Har biri rasmiy 30 soniyalik parcha.
      </p>
      <ol className="chart-list">
        {tracks.map((track, index) => {
          const active = track.id === currentId
          return (
            <li key={track.id}>
              <button
                className={`chart-row ${active ? 'chart-row--active' : ''}`}
                onClick={() => onPlay(index)}
                aria-current={active ? 'true' : undefined}
              >
                <span className="chart-rank">{track.rank}</span>
                {track.thumb ? (
                  <img className="station-art" src={track.thumb} alt="" loading="lazy" />
                ) : (
                  <span className="station-art station-art--empty" />
                )}
                <span className="station-text">
                  <span className="station-name">{track.title}</span>
                  <span className="station-desc">{track.artist}</span>
                </span>
                {active && playing && (
                  <span className="active-eq" aria-label="Ijro etilmoqda"><span /><span /><span /></span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}
