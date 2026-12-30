import type { DoodleName } from '../components/Doodles'
import type { ILLUSTRATIONS } from '../components/MonthFlowers'

export interface MonthTheme {
  /** Shown until the owner writes their own. */
  quote: string
  illustration: keyof typeof ILLUSTRATIONS
  /** Beside the calendar's title. */
  doodle: DoodleName
  /** In the calendar's empty squares, on Monday, Wednesday, Friday and Sunday. */
  blanks: [DoodleName, DoodleName, DoodleName, DoodleName]
}

/** Everything that differs from one month to the next, apart from its dates. */
export const MONTH_THEMES: Record<number, MonthTheme> = {
  1: { quote: 'Begin quietly. There is time.', illustration: 'snowdrops', doodle: 'snowflake', blanks: ['mug', 'mitten', 'leaf', 'stars'] },
  2: { quote: 'Small warm things are enough.', illustration: 'willow', doodle: 'envelope', blanks: ['mug', 'candle', 'mitten', 'cake'] },
  3: { quote: 'Something is always about to open.', illustration: 'daffodils', doodle: 'bird', blanks: ['plant', 'leaf', 'pencil', 'bird'] },
  4: { quote: 'Let the light in a little longer.', illustration: 'cherry', doodle: 'flowers', blanks: ['bird', 'plant', 'bubbles', 'flowers'] },
  5: { quote: 'Grow slowly, and in every direction.', illustration: 'lily', doodle: 'plant', blanks: ['flowers', 'bird', 'plane', 'leaf'] },
  6: { quote: 'Stay out until the sky goes blue.', illustration: 'poppies', doodle: 'sun', blanks: ['camera', 'flowers', 'sun', 'plane'] },
  7: { quote: 'Leave one afternoon with nothing in it.', illustration: 'lavender', doodle: 'plane', blanks: ['sun', 'camera', 'popcorn', 'mountains'] },
  8: { quote: 'Turn towards what warms you.', illustration: 'sunflower', doodle: 'mountains', blanks: ['plane', 'sun', 'camera', 'flowers'] },
  9: { quote: 'Gather what you have grown.', illustration: 'wheat', doodle: 'books', blanks: ['pencil', 'books', 'leaf', 'mug'] },
  10: { quote: 'Let go of it beautifully.', illustration: 'oak', doodle: 'leaf', blanks: ['mug', 'cat', 'leaf', 'moon'] },
  11: { quote: 'Come in, and light the lamp.', illustration: 'rosehips', doodle: 'candle', blanks: ['books', 'mug', 'candle', 'cat'] },
  12: { quote: 'Look how far you have come.', illustration: 'fir', doodle: 'stars', blanks: ['snowflake', 'cake', 'mitten', 'envelope'] },
}
