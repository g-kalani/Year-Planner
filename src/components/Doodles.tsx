/**
 * Small ink-and-wash drawings in the margins. Decorative only, so always hidden from assistive technology.
 * They sit beside a title, or in space a page has left over, and never where something is written.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { MONTH_THEMES } from '../config/months'
import { MONTH_NAMES } from '../lib/dates'

const wash = (name: 'honey' | 'rose' | 'sage' | 'water' | 'dusk' | 'taupe' | 'paper' | 'cream', d: string, opacity = 0.85) =>
  <path d={d} fill={`var(--color-${name})`} fillOpacity={opacity} stroke="none" />

/** Each is drawn in a 48 by 48 square. The wash is a little out of register with the line, as if painted by hand. */
const DRAWINGS = {
  mug: <>{wash('rose', 'M11 21h22c0 9 0 19-5 21H16c-5-3-5-12-5-21z')}<path d="M10 20c8 1 15 1 23 0 .4 10-.6 18-5 21.500-4 .8-9 .7-13 0C10.500 38 9.600 29 10 20zM33 24c8-2 9 11-1.500 11M16 14c-2-3 2-4 0-8M22 14c-2-3 2-4 0-8M28 14c-2-3 2-4 0-8M15 28c2-2 4 2 6 0s4 2 6 0" /></>,
  moon: <>{wash('honey', 'M30 8C18 7 10 16 12 27c2 10 13 15 22 10C22 35 20 18 30 8z')}<path d="M29 7C17 6 9 16 11 27c2 11 14 16 24 9.500C23 34 19 18 29 7zM36 12v6M33 15h6M40 24v4M38 26h4M31 22h4l-4 5h4" /></>,
  books: <>{wash('sage', 'M8 34h32v7H8z')}{wash('honey', 'M11 26h27v8H11z')}{wash('rose', 'M9 18h26v8H9z')}<path d="M7.500 33.500c10-.6 22-.4 32.500 0v7.500c-11 .5-22 .4-32.500 0zM11 26c9-.4 18-.4 27 0v7.500M11 26v7.500M9 18.500c9-.6 17-.5 26 0V26M9 18.500V26M13 34v7M33 26v7M14 18.500V26M22 18c-1-5 2-9 6-10 1 5-2 9-6 10zM22 18c-3-1-6-4-6-8 4 0 6 4 6 8z" /></>,
  popcorn: <>{wash('rose', 'M13 22h6l1 20h-4zM29 22h6l-3 20h-4z')}{wash('honey', 'M11 21c-2-5 3-8 6-6 1-6 9-6 10-1 4-3 10 1 8 7z', 0.75)}<path d="M12 22c8 1 16 1 24 0l-4 20c-5 .7-11 .7-16 0zM20 22.500l1 20M28 22.500l-1 20M12 21c-3-5 2-9 5-6 1-7 9-7 10-1 5-3 10 1 8 7M18 17c2-1 3 0 4 2M28 18c1-2 3-2 4-1" /></>,
  envelope: <>{wash('cream', 'M7 14h35v24H7z', 1)}{wash('rose', 'M24 32c-5-3-7-6-5-8.500 2-2 4-.5 5 1 1-1.500 3-3 5-1 2 2.500 0 5.500-5 8.500z', 1)}<path d="M6.500 13.500c12-.6 23-.5 35 0 .4 8 .3 16 0 24-12 .6-23 .5-35 0-.4-8-.4-16 0-24zM7 14l12 10M41 14L29 24M24 32c-5-3-7-6-5-8.500 2-2 4-.5 5 1 1-1.500 3-3 5-1 2 2.500 0 5.500-5 8.500z" /></>,
  sun: <>{wash('honey', 'M25 15a10 10 0 100 20 10 10 0 000-20z')}<path d="M24 14.500c13-.5 13 19.500 0 19.500-13 0-13-19 0-19.500zM24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.500 3.500M34.500 34.500L38 38M10 38l3.500-3.500M34.500 13.500L38 10M20 26c2 3 6 3 8 0M20.500 21v.5M27.500 21v.5" /></>,
  bird: <>{wash('water', 'M11 24c2-10 16-12 20-4 1 9-5 15-12 14-6-1-8-5-8-10z')}{wash('rose', 'M24 24c5 0 8 3 7 5-1 4-6 6-10 5 3-3 4-6 3-10z', 0.8)}<path d="M8 20c4 2 6 1 9-2 5-6 14-5 15 3l5 1.500-5 2C32 32 26 36 19 34 12 33 10 27 8 20zM15 23c2 4 6 5 10 2M28 19.500v.5M20 34.500v5M25 33.500v6M5 40c12-2 26-2 38 0M36 39c0-3 3-4 5-4 0 3-2 4-5 4z" /></>,
  plant: <>{wash('rose', 'M15 30h19l-3 13H18z')}{wash('sage', 'M24 28C14 27 11 19 12 13c8 1 12 7 12 15zM25 26c0-9 5-14 12-15 1 8-4 14-12 15z')}<path d="M14 30c7 .6 13 .6 20 0l-3 12.500c-4 .6-9 .6-13 0zM24 30c0-6 0-11-1-17M24 28C14 27 11 19 12 13c8 1 12 7 12 15zM25 26c0-9 5-14 12-15 1 8-4 14-12 15zM23 14c-4-3-3-7 0-10 3 3 4 7 0 10z" /></>,
  candle: <>{wash('honey', 'M24 6c5 5 5 10 0 11-5-1-4-6 0-11z')}{wash('dusk', 'M18 21h13v19H18z')}<path d="M24 5c5 5 5 11 0 12-5-1-5-7 0-12zM24 14v7M17.500 21.500c4-1 9-1 13 0V40h-13zM17.500 25c2 0 2 4 4 4s1-5 3-5 1 3 3 3 2-3 3-3M9 40c10 3 20 3 30 0M8 14l3 1M40 14l-3 1" /></>,
  pencil: <>{wash('honey', 'M12 31L31 11l7 7-20 19z')}{wash('rose', 'M31 11c2-4 5-4 8-1s3 5-1 8z')}<path d="M9 40l3-10L32 10c3-3 9 3 6 7L18 37zM12 30c3 1 5 3 6 7M29 13l7 7M9 40l3.500-1.500M24 42c4-3 6 2 9 0s4-1 7-1" /></>,
  plane: <>{wash('water', 'M6 23L42 8 30 38 22 28z', 0.7)}<path d="M6 22L42 7 30 38l-9-10zM42 7L21 28v11l5-6M6 38c3-2 5 1 8-1M4 32c2-1 3 0 5-1" /></>,
  camera: <>{wash('taupe', 'M8 17h33v21H8z', 0.5)}{wash('water', 'M25 21a7 7 0 100 14 7 7 0 000-14z')}<path d="M7 16.500c3-.3 6-.3 9-.3l3-5h11l3 5c3 0 5 0 8 .3.500 7 .4 14 0 21-12 .6-23 .5-34 0-.4-7-.4-14 0-21zM24 20c9.500 0 9.500 14 0 14s-9.500-14 0-14zM21 26c0-2 1-3 3-3M36 21h1.500" /></>,
  cake: <>{wash('rose', 'M9 26c10-2 21-2 31 0v6H9z')}{wash('cream', 'M9 32h31v9H9z', 1)}{wash('honey', 'M24 7c3 4 2 6 0 7-2-1-3-3 0-7z')}<path d="M8.500 26c10-1.500 21-1.500 31 0V41c-10 .8-21 .8-31 0zM8.500 30c3 4 5 4 8 0 2 4 5 4 8 0 2 4 5 4 8 0 2 3 5 3 7 0M24 24v-9M24 6.500c3 4 2 7 0 7.500-2-.5-3-3.500 0-7.500zM5 41.500c12 1 26 1 38 0" /></>,
  flowers: <>{wash('rose', 'M15 10a6 6 0 100 12 6 6 0 000-12z')}{wash('honey', 'M33 15a6 6 0 100 11 6 6 0 000-11z')}{wash('sage', 'M23 40c-6 0-9-3-10-8 6 0 9 3 10 8zM25 42c0-5 3-8 9-9 0 5-3 9-9 9z')}<path d="M15 16.500c-7 0-5-8 0-6 0-6 8-4 5.500.8 6 .5 3 8-1 6.200 0 6-8 4-4.500-1zM15 14.500h1.500M33 21c-6 1-6-6-1-5.500 0-6 7-4 6 .5 5 1 3 7-1 6.500 0 5-6 4-4-1.500zM33 19.500h1M17 21c4 6 6 13 6 24M33 25c-4 6-8 11-9 20M23 40c-6 0-9-3-10-8 6 0 9 3 10 8zM25 42c0-5 3-8 9-9 0 5-3 9-9 9z" /></>,
  key: <>{wash('honey', 'M14 14a8 8 0 100 15 8 8 0 000-15z')}<path d="M14 13c10-1 11 15 0 15.500C3 28.500 4 13 14 13zM14 18c4 0 4 5.500 0 5.500s-4-5.500 0-5.500zM21 21c7 1 14 1 22 .5M36 22v6M41 22v5M31 22v4" /></>,
  bubbles: <>{wash('water', 'M10 25h28l-3 16H13z', 0.8)}{wash('honey', 'M27 12h9v9h-9z', 0.6)}<path d="M9 25c10 1 20 1 30 0l-4 16.500c-7 .7-14 .7-21 0zM9 25c2-16 28-16 30 0M15 21c-4 0-4-6 0-6s4 6 0 6zM23 20c-5 0-5-8 0-8s5 8 0 8zM31 21c-3 0-3-5 0-5s3 5 0 5zM17 9c-2 0-2-3 0-3s2 3 0 3zM30 9c-2 0-2-4 0-4s2 4 0 4z" /></>,
  mountains: <>{wash('sage', 'M4 40L17 18l9 13 6-9 13 18z')}{wash('honey', 'M36 8a4 4 0 100 9 4 4 0 000-9z')}<path d="M3 40L17 17l9 14 6-9 13 18M12.500 25c2 2 3-1 5 1s3-1 4 0M17 17V6l8 3.500-8 3M36 8c6 0 6 9 0 9s-6-9 0-9zM2 41c14 1 29 1 44 0" /></>,
  paints: <>{wash('cream', 'M22 9C9 9 4 20 6 28c3 11 16 13 19 9 2-3-2-5 1-8 4-3 12 2 14-6C42 14 33 9 22 9z', 1)}{wash('rose', 'M15 16a3 3 0 100 6 3 3 0 000-6z', 1)}{wash('honey', 'M24 13a3 3 0 100 6 3 3 0 000-6z', 1)}{wash('water', 'M12 25a3 3 0 100 6 3 3 0 000-6z', 1)}{wash('sage', 'M32 17a3 3 0 100 6 3 3 0 000-6z', 1)}<path d="M22 8.500C9 9 4 20 6 28c3 11 16 13 19 9 2-3-2-5 1-8 4-3 12 2 14-6C42 14 33 8 22 8.500zM15 16c4 0 4 6 0 6s-4-6 0-6zM24 13c4 0 4 6 0 6s-4-6 0-6zM12 25c4 0 4 6 0 6s-4-6 0-6zM32 17c4 0 4 6 0 6s-4-6 0-6z" /></>,
  mitten: <>{wash('water', 'M14 34V18c0-13 18-13 18 0v4c3-5 9-3 7 2-2 4-5 6-7 10z')}{wash('paper', 'M12 34h22v8H12z', 1)}<path d="M14 34c-.6-6-.5-11 0-17 1-12 17-12 18 0v5c3-5 9-3 7 2-2 4-5 6-7 10M12 34c8-.8 14-.8 22 0v8c-8 .8-14 .8-22 0zM17 35v7M22 34.500V42M27 34.500V42M23 14v8M19 18h8M20.500 15.500l5 5M25.500 15.500l-5 5" /></>,
  snowflake: <>{wash('water', 'M24 9l13 7.500v15L24 39l-13-7.500v-15z', 0.35)}<path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19M20 8l4 4 4-4M20 40l4-4 4 4M8 20l5.500-1.500L12 13M40 28l-5.500 1.500L36 35M36 13l-1.500 5.500L40 20M12 35l1.500-5.500L8 28" /></>,
  cat: <>{wash('honey', 'M9 34c0-11 12-15 22-10 9 3 10 13 4 15H13c-3 0-4-2-4-5z', 0.75)}{wash('rose', 'M30 21l2-6 4 4zM40 20l3-4 0 6z', 0.8)}<path d="M29 25c-10-6-21-1-21 9 0 4 3 6 7 6h22c5-1 6-6 5-9M29 25l2-10 5 4.500h4L44 15c2 7 2 14-2 16.500-5 2.500-12 1-13-6.500zM33 25c1 1 2 1 3 0M39 25c1 1 2 1 3 0M37 27.500l.8.6.8-.6M15 40c-4-5 4-8 11-6M12 12h5l-5 6h5M20 5h4l-4 5h4" /></>,
  stars: <>{wash('honey', 'M20 9l4 9 10 1-7 6 2 10-9-5-9 5 2-10-7-6 10-1z')}<path d="M20 8c2 3 3 6 4 10 3 .5 7 1 10 1.500-3 2-5 4-7 6 .6 3 1.500 6 2 9.500-3-1.500-6-3-9-5-3 2-6 3.500-9 5 .5-3.500 1-6.500 2-9.500-2-2-5-4-7-6 3-.5 7-1 10-1.500 1-4 2-7 4-10zM39 7v7M35.500 10.500h7M40 33v6M37 36h6" /></>,
  leaf: <>{wash('sage', 'M9 40C8 20 20 8 41 8c0 20-11 32-29 27z')}<path d="M7 43C12 30 20 21 32 15M9 37C6 19 19 7 41 7.500 41 28 30 40 11 36M17 29l-1-8M22 24V15M20 30l9 1M26 24l9 .5" /></>,
} satisfies Record<string, ReactNode>

export type DoodleName = keyof typeof DRAWINGS

export const Doodle = ({ name, className = '' }: { name: DoodleName; className?: string }) => (
  <svg viewBox="0 0 48 48" data-doodle={name} aria-hidden="true" className={`pointer-events-none shrink-0 text-brown ${className}`}
    fill="none" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round">{DRAWINGS[name]}</svg>
)

interface Scene { title?: DoodleName; corner?: DoodleName[] }
/** By page. Month pages are listed by their part, so every month shares them. */
const SCENES: Record<string, Scene> = {
  contents: { title: 'leaf' },
  today: { title: 'mug' },
  'today-evening': { title: 'moon', corner: ['candle', 'cat', 'mug'] },
  search: { title: 'key', corner: ['books', 'cat', 'stars'] },
  'repeating-tasks': { title: 'plant', corner: ['mug', 'plant', 'bird'] },
  welcome: { title: 'sun' },
  'at-a-glance': { title: 'stars' },
  'yearly-goals': { title: 'mountains' },
  'yearly-goals-2': { title: 'plane' },
  'vision-board': { title: 'paints' },
  'bucket-list': { title: 'plane', corner: ['mountains', 'flowers', 'camera'] },
  'important-dates': { title: 'cake', corner: ['envelope', 'flowers', 'stars'] },
  letter: { title: 'envelope' },
  'year-in-pixels': { title: 'paints' },
  goals: { title: 'pencil', corner: ['plant', 'cat', 'mug'] },
  outlook: { title: 'bird' },
  habits: { title: 'plant' },
  sleep: { title: 'moon' },
  books: { title: 'books', corner: ['candle', 'cat', 'books'] },
  shows: { title: 'popcorn', corner: ['moon', 'popcorn', 'mug'] },
  gratitude: { title: 'flowers', corner: ['leaf', 'bird', 'sun'] },
  reflection: { title: 'candle' },
  scrapbook: { title: 'camera' },
  memories: { title: 'camera' },
  'sunday-reset': { title: 'bubbles' },
  'week-review': { corner: ['plant', 'candle', 'mug'] },
  'brain-dump': { title: 'pencil', corner: ['stars', 'pencil', 'plane'] },
  notes: { title: 'mug', corner: ['leaf', 'bird', 'flowers'] },
  'tracker-settings': { title: 'paints' },
  backup: { title: 'key', corner: ['plant', 'cat', 'books'] },
}
const MONTH_PART = new RegExp(`^(${MONTH_NAMES.join('|').toLowerCase()})-(.+)$`)
export function sceneOf(slug: string): Scene {
  const [, name, part] = MONTH_PART.exec(slug) ?? []
  if (part === 'calendar') return { title: MONTH_THEMES[MONTH_NAMES.findIndex((m) => m.toLowerCase() === name) + 1]!.doodle }
  return SCENES[part ?? slug] ?? {}
}

/** The page being drawn, so its heading can find its own doodle. */
export const PageSlug = createContext('')

export function TitleDoodle() {
  const name = sceneOf(useContext(PageSlug)).title
  return name ? <Doodle name={name} className="title-doodle" /> : null
}

/** Fills whatever height a page has left. In a small space it stays empty, so it never causes scrolling. */
export function CornerDoodles({ slug }: { slug: string }) {
  const names = sceneOf(slug).corner
  if (!names) return null
  return <div className="corner-room" aria-hidden="true"><div className="corner">{names.map((n, i) => <Doodle key={n} name={n} className={i === 1 ? 'size-[76px]' : 'size-[52px]'} />)}</div></div>
}

const WEEK_DOODLES: DoodleName[] = ['mug', 'mitten', 'bird', 'plant', 'cat', 'sun', 'flowers', 'plane', 'leaf', 'candle', 'stars', 'pencil', 'moon']
/** Each week has its own pair, so neighbouring weeks do not look alike. */
export function weekDoodle(week: number, side: 0 | 1): DoodleName {
  const name = WEEK_DOODLES[(week - 1 + side * 5) % WEEK_DOODLES.length]!
  return name === 'mitten' && week > 9 && week < 48 ? 'camera' : name
}
