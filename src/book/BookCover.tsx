import { Sprig } from '../components/Botanicals'
import { DEFAULT_SUBTITLE, JOURNAL_YEAR } from '../config/journal'

export function BookCover({ subtitle }: { subtitle?: string }) {
  return (
    <div className="cloth relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[3px_5px_5px_3px] text-cream">
      {/* the hinge */}
      <span className="absolute inset-y-0 left-0 w-[26px] bg-[linear-gradient(to_right,rgb(74_59_51/.35),rgb(74_59_51/.08)_70%,rgb(74_59_51/.4)_92%,transparent)]" />
      {/* a debossed double frame */}
      <span className="absolute inset-y-[5%] left-[calc(26px+5%)] right-[6%] rounded-[2px] border border-cream/55" />
      <span className="absolute inset-y-[6.2%] left-[calc(26px+6.4%)] right-[7.4%] rounded-[2px] border border-cream/25" />
      <span className="relative flex flex-col items-center pl-[26px] text-center">
        <Sprig className="mb-[4%] h-[clamp(110px,24vh,210px)] text-honey" />
        <span className="font-serif text-[clamp(64px,11vh,96px)] font-medium leading-none oldstyle-nums">{JOURNAL_YEAR}</span>
        <span className="my-4 h-px w-16 bg-cream/60" />
        <span className="max-w-[300px] px-4 font-serif text-[22px] italic leading-snug">{subtitle || DEFAULT_SUBTITLE}</span>
      </span>
    </div>
  )
}
