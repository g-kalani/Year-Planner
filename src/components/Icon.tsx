const PATHS = {
  close: 'M5 5l10 10M15 5L5 15',
  left: 'M12 4l-6 6 6 6',
  right: 'M8 4l6 6-6 6',
  up: 'M4 12l6-6 6 6',
  down: 'M4 8l6 6 6-6',
  plus: 'M10 4v12M4 10h12',
  minus: 'M4 10h12',
  menu: 'M4 6h12M4 10h12M4 14h8',
  sun: 'M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4',
  leaf: 'M4 16C4 8 8 4 16 4c0 8-4 12-10 11M4 16c2-4 5-6 8-8',
  heart: 'M10 16C5 12.5 3 10 3 7.5A3.5 3.5 0 0110 6a3.5 3.5 0 017 1.5C17 10 15 12.5 10 16z',
  star: 'M10 3l2 4.7 5 .4-3.8 3.3 1.2 5L10 13.7 5.6 16.400l1.2-5L3 8.100l5-.4z',
  front: 'M7 7h9v9H7zM4 13V4h9',
  turn: 'M15.5 7A6 6 0 104 10M15.5 3v4h-4',
  later: 'M3 10h12M11 6l4 4-4 4M17.500 5v10',
  search: 'M9 3.500a5.500 5.500 0 100 11 5.500 5.500 0 000-11M13 13l4 4',
  repeat: 'M4 9a5 5 0 015-4h6l-2.500-2.500M16 11a5 5 0 01-5 4H5l2.500 2.500',
  swap: 'M4 7h11l-3-3M16 13H5l3 3',
} as const

export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 18 }: { name: IconName; size?: number }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.4}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
