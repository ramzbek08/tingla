const Svg = ({ children, viewBox = '0 0 24 24' }) => (
  <svg viewBox={viewBox} fill="currentColor" aria-hidden="true">
    {children}
  </svg>
)

export const PlayIcon = () => (
  <Svg>
    <path d="M8 5v14l11-7z" />
  </Svg>
)

export const StopIcon = () => (
  <Svg>
    <path d="M7 7h10v10H7z" />
  </Svg>
)

export const PrevIcon = () => (
  <Svg>
    <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
  </Svg>
)

export const NextIcon = () => (
  <Svg>
    <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
  </Svg>
)

export const MuteIcon = () => (
  <Svg>
    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
  </Svg>
)

export const VolumeLowIcon = () => (
  <Svg>
    <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
  </Svg>
)

export const VolumeHighIcon = () => (
  <Svg>
    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
  </Svg>
)

export const PersonIcon = () => (
  <Svg viewBox="0 0 20 20">
    <path d="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-7 9a7 7 0 1 1 14 0H3z" />
  </Svg>
)

export const StarIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </svg>
)

export const ShareIcon = () => (
  <Svg>
    <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 0 0 21 5a3 3 0 1 0-5.91.7L8.04 9.81A2.99 2.99 0 0 0 3 12a3 3 0 0 0 5.04 2.19l7.12 4.16c-.05.21-.08.43-.08.65A2.92 2.92 0 1 0 18 16.08z" />
  </Svg>
)

export const MoonIcon = () => (
  <Svg>
    <path d="M12.3 2a9 9 0 1 0 9.7 11.4A7.5 7.5 0 0 1 12.3 2z" />
  </Svg>
)

export const SearchIcon = () => (
  <Svg>
    <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </Svg>
)

export const Logo = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="tingla-logo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8b5cf6" />
        <stop offset="1" stopColor="#3b82f6" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#tingla-logo)" />
    <g fill="#fff">
      <rect x="7" y="13" width="3" height="6" rx="1.5" />
      <rect x="12" y="9" width="3" height="14" rx="1.5" />
      <rect x="17" y="11" width="3" height="10" rx="1.5" />
      <rect x="22" y="14" width="3" height="4" rx="1.5" />
    </g>
  </svg>
)
