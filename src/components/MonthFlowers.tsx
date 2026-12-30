/** The plant on each month's cover, February to December, drawn in the manner of January's snowdrops. */
import { bezier, leaf, line, Snowdrops, type P } from './Botanicals'

const rad = (deg: number) => (deg * Math.PI) / 180
const n = (v: number) => v.toFixed(1)

/** A leaf or petal. Angles are in degrees: 0 points right, -90 up. */
function Leaf({ at, angle, length, width, tone = 0.14, paper = false, rib = true }: { at: P; angle: number; length: number; width: number; tone?: number; paper?: boolean; rib?: boolean }) {
  const s = leaf(at, rad(angle), length, width)
  return (
    <>
      <path d={s.outline} fill={paper ? 'var(--color-paper)' : 'currentColor'} fillOpacity={paper ? 1 : tone} />
      {rib && <path d={s.rib} strokeWidth={0.5} />}
    </>
  )
}

/** Petals around a centre. */
const Ring = ({ at, count, length, width, turn = 0, inner = 0, squash = 1, rib = true }: { at: P; count: number; length: number; width: number; turn?: number; inner?: number; squash?: number; rib?: boolean }) => (
  <g transform={`translate(${at}) scale(1 ${squash})`}>
    {Array.from({ length: count }, (_, i) => {
      const a = turn + (360 * i) / count
      return <Leaf key={i} at={[Math.cos(rad(a)) * inner, Math.sin(rad(a)) * inner]} angle={a} length={length} width={width} paper rib={rib} />
    })}
  </g>
)

/** A five-petalled blossom, as on a cherry. */
const Blossom = ({ at, size, turn = 0 }: { at: P; size: number; turn?: number }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`} strokeWidth={1.1 / size}>
    {[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0C-9 -4 -10 -15 -4 -19L0 -16.500L4 -19C10 -15 9 -4 0 0Z" fill="var(--color-paper)" />)}
    {[20, 65, 110, 160, 205, 250, 300, 340].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 -2V-8" strokeWidth={0.6 / size} />)}
    <circle r={2.4} fill="currentColor" fillOpacity={0.4} />
  </g>
)

const Ground = () => <path d="M58 266C84 260 98 268 120 264C146 260 160 269 186 264M84 272C104 269 132 274 158 271" strokeWidth={0.8} />
const frame = (children: React.ReactNode) => ({ className = '' }: { className?: string }) => <svg viewBox="0 0 240 280" className={className} {...line}>{children}</svg>

/** February: pussy willow. */
const twig = (from: P, via: P, to: P, count: number) => (
  <g key={String(to)}>
    <path d={`M${from}Q${via} ${to}`} strokeWidth={1.8} />
    {Array.from({ length: count }, (_, i) => {
      const { p, angle } = bezier(from, via, to, 0.3 + (0.7 * i) / (count - 1))
      const tip = i === count - 1, side = i % 2 ? 1 : -1
      return (
        <g key={i} transform={`translate(${p.map(n)}) rotate(${n((angle * 180) / Math.PI + 90 + (tip ? 0 : side * 32))}) scale(${n(1.15 - i * 0.035)})`}>
          <path d="M0 0C-8 -4 -8 -20 0 -25C8 -20 8 -4 0 0Z" fill="var(--color-paper)" />
          <path d="M-3 -8L-4 -12M0 -9V-14M3 -8L4 -12M-2 -16L-2.500 -20M2 -16L2.500 -20" strokeWidth={0.6} />
          <path d="M-5 -5C-5 1 -2 3 0 3C2 3 5 1 5 -5C2 -2 -2 -2 -5 -5Z" fill="currentColor" fillOpacity={0.5} />
        </g>
      )
    })}
  </g>
)
const PussyWillow = frame(<>{twig([112, 264], [96, 150], [62, 48], 7)}{twig([120, 264], [128, 140], [126, 34], 8)}{twig([128, 264], [156, 170], [190, 84], 6)}<Ground /></>)

/** March: daffodils. */
const Daffodil = ({ at, size, turn }: { at: P; size: number; turn: number }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`}>
    <Ring at={[0, 0]} count={6} length={34} width={11} turn={-90} squash={0.94} />
    <path d="M-12 -2C-15 -9 -12 -14 -7 -13C-4 -17 3 -17 6 -13C12 -14 15 -8 12 -2C15 4 11 10 6 9C2 13 -4 13 -7 9C-12 10 -15 4 -12 -2Z" fill="var(--color-paper)" />
    <path d="M-12 -2C-15 -9 -12 -14 -7 -13C-4 -17 3 -17 6 -13C12 -14 15 -8 12 -2C15 4 11 10 6 9C2 13 -4 13 -7 9C-12 10 -15 4 -12 -2Z" fill="currentColor" fillOpacity={0.22} />
    <ellipse cy={-2} rx={6.500} ry={6} fill="currentColor" fillOpacity={0.25} /><path d="M0 -5V1M-3 -3V0M3 -3V0" strokeWidth={0.7} />
  </g>
)
const Daffodils = frame(
  <>
    <Leaf at={[108, 264]} angle={-112} length={150} width={8} /><Leaf at={[130, 264]} angle={-66} length={140} width={8} /><Leaf at={[118, 264]} angle={-97} length={120} width={7} /><Leaf at={[136, 264]} angle={-50} length={92} width={7} />
    <path d="M114 264C110 190 98 140 88 104M124 264C130 180 142 120 152 82M130 264C142 220 164 184 186 164" strokeWidth={1.6} />
    <Daffodil at={[86, 88]} size={1.05} turn={-14} /><Daffodil at={[156, 64]} size={1.15} turn={12} /><Daffodil at={[192, 154]} size={0.8} turn={26} /><Ground />
  </>,
)

/** April: a cherry branch. */
const Cherry = frame(
  <>
    <path d="M26 236C62 206 88 184 116 150C142 118 168 92 214 62M88 180C84 146 74 120 54 96M136 126C162 130 186 134 208 152M116 150C118 118 122 92 116 62" strokeWidth={2.2} />
    <path d="M32 238C66 211 92 188 120 153" strokeWidth={0.8} />
    <Leaf at={[70, 197]} angle={64} length={34} width={8} /><Leaf at={[160, 101]} angle={76} length={32} width={8} /><Leaf at={[208, 66]} angle={-68} length={30} width={7} /><Leaf at={[100, 168]} angle={40} length={28} width={7} />
    <Blossom at={[52, 92]} size={1.15} turn={-20} /><Blossom at={[80, 134]} size={0.95} turn={30} /><Blossom at={[114, 60]} size={1.2} turn={10} /><Blossom at={[122, 104]} size={0.85} turn={50} /><Blossom at={[172, 90]} size={1.1} turn={-12} /><Blossom at={[208, 150]} size={1.1} turn={24} /><Blossom at={[168, 134]} size={0.8} turn={-40} />
    {([[216, 60, 40], [38, 226, -70], [60, 116, -60]] as const).map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 0V-8M0 -8C-6 -11 -5 -19 0 -21C5 -19 6 -11 0 -8Z" fill="var(--color-paper)" /><path d="M-3 -9C-2 -12 2 -12 3 -9" /></g>)}
  </>,
)

/** May: lily of the valley. */
const bells = (from: P, via: P, to: P, count: number) => (
  <>
    <path d={`M${from}Q${via} ${to}`} strokeWidth={1.4} />
    {Array.from({ length: count }, (_, i) => {
      const { p: [x, y] } = bezier(from, via, to, 0.42 + (0.58 * i) / (count - 1))
      const side = i % 2 ? 1 : -1, s = 1.15 - i * 0.07, dx = side * 13 * s
      return (
        <g key={i}><path d={`M${n(x)} ${n(y)}Q${n(x + dx)} ${n(y - 6)} ${n(x + dx)} ${n(y + 5)}`} strokeWidth={0.8} />
          <g transform={`translate(${n(x + dx)} ${n(y + 5)}) scale(${n(s)})`}><path d="M0 0C-9 1 -9 10 -10 14C-7 13 -6 17 -3 14C-1 17 1 17 3 14C6 17 7 13 10 14C9 10 9 1 0 0Z" fill="var(--color-paper)" /><path d="M0 14V17" strokeWidth={0.7} /></g></g>
      )
    })}
  </>
)
const LilyOfTheValley = frame(
  <>
    <Leaf at={[112, 264]} angle={-118} length={186} width={30} /><Leaf at={[130, 264]} angle={-58} length={168} width={28} />
    <path d="M106 250C84 200 62 160 40 124M100 252C70 210 56 180 44 146M138 250C160 206 184 170 206 142M142 254C176 214 194 188 208 164" strokeWidth={0.5} />
    {bells([120, 264], [104, 80], [152, 44], 8)}<Ground />
  </>,
)

/** June: poppies. */
const Poppy = ({ at, size, turn }: { at: P; size: number; turn: number }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`}>
    <path d="M-4 6C-34 6 -42 -16 -32 -32C-22 -42 -8 -36 0 -28C10 -40 26 -40 33 -30C42 -14 32 8 4 6Z" fill="var(--color-paper)" />
    <path d="M-4 6C-34 6 -42 -16 -32 -32C-22 -42 -8 -36 0 -28C10 -40 26 -40 33 -30C42 -14 32 8 4 6Z" fill="currentColor" fillOpacity={0.1} />
    <path d="M0 8C-22 10 -26 -10 -18 -20C-8 -27 8 -27 18 -20C26 -10 22 10 0 8Z" fill="var(--color-paper)" />
    <path d="M-12 2C-14 -6 -13 -11 -11 -15M12 2C14 -6 13 -11 11 -15M-26 -10C-27 -18 -26 -24 -24 -28M26 -10C28 -18 27 -24 25 -28M-5 3C-6 -2 -5 -6 -4 -9M5 3C6 -2 5 -6 4 -9" strokeWidth={0.6} />
    <path d="M-5 7C-3 11 3 11 5 7" fill="currentColor" fillOpacity={0.4} />
  </g>
)
const Poppies = frame(
  <>
    <path d="M116 264C112 200 96 150 84 108M124 264C130 180 148 120 158 78M130 264C146 226 176 198 196 178M110 264C96 232 70 214 50 190C42 180 44 168 52 164" strokeWidth={1.4} />
    <Leaf at={[106, 196]} angle={-160} length={38} width={7} /><Leaf at={[112, 224]} angle={-146} length={46} width={7} /><Leaf at={[133, 200]} angle={-40} length={40} width={7} /><Leaf at={[127, 234]} angle={-24} length={52} width={8} /><Leaf at={[140, 150]} angle={-150} length={30} width={6} /><Leaf at={[99, 160]} angle={-36} length={28} width={6} />
    <Poppy at={[82, 100]} size={1.05} turn={-10} /><Poppy at={[160, 70]} size={1.2} turn={8} />
    <g transform="translate(198 174) rotate(28)"><path d="M0 4C-11 2 -11 -16 0 -19C11 -16 11 2 0 4ZM-9 -20C-4 -25 4 -25 9 -20C4 -17 -4 -17 -9 -20Z" fill="var(--color-paper)" /><path d="M-4 1C-6 -6 -5 -12 -3 -16M4 1C6 -6 5 -12 3 -16M0 2V-17" strokeWidth={0.6} /></g>
    <g transform="translate(53 164) rotate(150)"><path d="M0 0C-9 -5 -8 -20 0 -24C8 -20 9 -5 0 0Z" fill="currentColor" fillOpacity={0.2} /><path d="M0 0C2 -8 2 -16 0 -24" strokeWidth={0.7} /></g><Ground />
  </>,
)

/** July: lavender. */
const spike = (from: P, via: P, to: P, tiers: number) => (
  <g key={String(to)}>
    <path d={`M${from}Q${via} ${to}`} strokeWidth={1.3} />
    {Array.from({ length: tiers }, (_, i) => {
      const { p, angle } = bezier(from, via, to, 0.55 + (0.45 * i) / (tiers - 1))
      const deg = (angle * 180) / Math.PI, s = 1.1 - i * 0.055
      return [-58, 58, -22, 22].map((a) => <Leaf key={`${i}${a}`} at={p} angle={deg + a} length={13 * s} width={4.200 * s} tone={Math.abs(a) > 30 ? 0.34 : 0.18} rib={false} />)
    })}
  </g>
)
const Lavender = frame(
  <>
    {spike([110, 264], [92, 160], [48, 78], 9)}{spike([115, 264], [106, 150], [90, 44], 10)}{spike([120, 264], [124, 150], [132, 26], 11)}{spike([125, 264], [142, 160], [172, 56], 10)}{spike([130, 264], [156, 176], [204, 100], 8)}
    <Leaf at={[112, 240]} angle={-136} length={62} width={4} /><Leaf at={[128, 240]} angle={-44} length={64} width={4} /><Leaf at={[110, 252]} angle={-154} length={50} width={4} /><Leaf at={[131, 252]} angle={-26} length={52} width={4} />
    <path d="M100 222C112 228 130 228 142 222M101 227C112 233 130 233 141 227M140 224C152 214 162 220 154 228C150 232 144 230 140 224ZM141 226L156 244M139 228L144 248" />
  </>,
)

/** August: a sunflower. */
const Sunflower = frame(
  <>
    <path d="M122 264C128 220 122 180 118 140M126 264C133 220 127 180 123 140" strokeWidth={1.4} />
    <Leaf at={[124, 214]} angle={-158} length={76} width={22} /><Leaf at={[128, 194]} angle={-24} length={78} width={22} />
    <path d="M100 205L84 190M84 199L68 190M104 206L90 216M152 183L166 168M170 175L184 164M150 184L166 194" strokeWidth={0.5} />
    <Ring at={[120, 92]} count={18} inner={28} length={46} width={9} turn={10} /><Ring at={[120, 92]} count={18} inner={28} length={38} width={9} />
    <circle cx={120} cy={92} r={31} fill="var(--color-paper)" /><circle cx={120} cy={92} r={31} fill="currentColor" fillOpacity={0.24} /><circle cx={120} cy={92} r={17} strokeWidth={0.7} />
    {Array.from({ length: 70 }, (_, i) => { const r = 3.450 * Math.sqrt(i), a = i * 2.39996; return <circle key={i} cx={n(120 + r * Math.cos(a))} cy={n(92 + r * Math.sin(a))} r={0.9} fill="currentColor" stroke="none" /> })}
    <Ground />
  </>,
)

/** September: ears of wheat. */
const ear = (from: P, via: P, to: P) => (
  <g key={String(to)}>
    <path d={`M${from}Q${via} ${to}`} strokeWidth={1.4} />
    {Array.from({ length: 8 }, (_, i) => {
      const { p, angle } = bezier(from, via, to, 0.62 + (0.38 * i) / 7)
      const deg = (angle * 180) / Math.PI
      return [-26, 26].map((a) => {
        const end = [p[0] + Math.cos(rad(deg + a * 0.55)) * 46, p[1] + Math.sin(rad(deg + a * 0.55)) * 46]
        return <g key={`${i}${a}`}><path d={`M${p.map(n)}L${end.map(n)}`} strokeWidth={0.5} /><Leaf at={p} angle={deg + a} length={21} width={6} tone={i % 2 ? 0.28 : 0.14} rib={false} /></g>
      })
    })}
  </g>
)
const Wheat = frame(
  <>
    {ear([108, 264], [96, 160], [54, 86])}{ear([116, 264], [112, 150], [104, 60])}{ear([124, 264], [134, 150], [154, 62])}{ear([132, 264], [152, 170], [196, 104])}
    <Leaf at={[112, 218]} angle={-150} length={66} width={6} /><Leaf at={[129, 210]} angle={-28} length={70} width={6} /><Leaf at={[118, 190]} angle={-60} length={44} width={5} /><Ground />
  </>,
)

/** October: oak and acorns. */
const OakLeaf = ({ at, turn, size }: { at: P; turn: number; size: number }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`}>
    <path d="M0 0C-3 -8 -12 -8 -14 -16C-15 -22 -9 -24 -8 -26C-18 -27 -25 -35 -21 -43C-18 -48 -12 -46 -11 -48C-19 -52 -22 -61 -16 -67C-12 -71 -8 -68 -7 -71C-8 -79 -4 -86 0 -87C4 -86 8 -79 7 -71C8 -68 12 -71 16 -67C22 -61 19 -52 11 -48C12 -46 18 -48 21 -43C25 -35 18 -27 8 -26C9 -24 15 -22 14 -16C12 -8 3 -8 0 0Z" fill="currentColor" fillOpacity={0.14} />
    <path d="M0 8V-80M0 -14L-9 -18M0 -14L9 -18M0 -32L-15 -40M0 -32L15 -40M0 -54L-12 -62M0 -54L12 -62" strokeWidth={0.7} />
  </g>
)
const Acorn = ({ at, turn }: { at: P; turn: number }) => (
  <g transform={`translate(${at}) rotate(${turn})`}>
    <path d="M-10 4C-11 20 -5 28 0 32C5 28 11 20 10 4Z" fill="var(--color-paper)" /><path d="M-5 9C-6 17 -4 22 -2 25" strokeWidth={0.6} />
    <path d="M-13 5C-14 -7 14 -7 13 5C6 8 -6 8 -13 5Z" fill="currentColor" fillOpacity={0.32} /><path d="M0 -4C0 -10 1 -14 4 -18M-8 1L-4 5M-3 -2L2 5M3 -3L8 4" strokeWidth={0.8} />
  </g>
)
const Oak = frame(
  <>
    <path d="M30 222C70 196 98 168 124 138C150 108 178 92 212 84" strokeWidth={2.2} />
    <OakLeaf at={[72, 192]} turn={-38} size={1.05} /><OakLeaf at={[120, 142]} turn={-22} size={1.15} /><OakLeaf at={[168, 100]} turn={12} size={0.95} /><OakLeaf at={[204, 86]} turn={38} size={0.6} /><OakLeaf at={[108, 156]} turn={136} size={1.05} />
    <Acorn at={[166, 146]} turn={-8} /><Acorn at={[190, 132]} turn={-24} /><path d="M170 129C166 116 160 108 152 108M200 119C194 108 184 100 176 98" />
  </>,
)

/** November: rose hips. */
const Hip = ({ at, turn = 0, size = 1 }: { at: P; turn?: number; size?: number }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`}>
    <path d="M0 0C-14 2 -15 22 -4 30H4C15 22 14 2 0 0Z" fill="var(--color-paper)" /><path d="M0 0C-14 2 -15 22 -4 30H4C15 22 14 2 0 0Z" fill="currentColor" fillOpacity={0.3} />
    <path d="M-4 30C-8 33 -9 37 -11 40M-2 30C-3 35 -3 39 -4 43M2 30C3 35 3 39 4 43M4 30C8 33 9 37 11 40M-7 8C-9 14 -8 19 -6 23" strokeWidth={0.8} />
  </g>
)
const RoseHips = frame(
  <>
    <path d="M40 40C80 60 116 92 134 136C148 172 150 210 142 258M96 74C120 66 150 62 180 70M124 116C100 126 82 144 70 164M142 160C166 156 188 162 204 176M147 200C132 206 118 214 110 224" strokeWidth={1.8} />
    <path d="M60 50L62 41M110 86L118 82M138 146L130 142M149 188L157 184M145 236L137 232M150 64L152 56M96 134L90 128" strokeWidth={1.1} />
    <Hip at={[180, 70]} turn={-14} size={1.1} /><Hip at={[70, 164]} turn={12} size={1.15} /><Hip at={[204, 176]} turn={-12} /><Hip at={[110, 224]} turn={10} size={0.85} /><Hip at={[150, 62]} turn={6} size={0.85} />
    <Leaf at={[78, 62]} angle={150} length={34} width={9} /><Leaf at={[78, 62]} angle={96} length={38} width={10} /><Leaf at={[106, 82]} angle={-94} length={34} width={9} /><Leaf at={[134, 136]} angle={-30} length={42} width={11} /><Leaf at={[134, 136]} angle={12} length={34} width={9} /><Leaf at={[100, 128]} angle={-150} length={36} width={9} /><Leaf at={[40, 40]} angle={-160} length={26} width={7} /><Leaf at={[148, 182]} angle={150} length={36} width={9} />
  </>,
)

/** December: fir with a cone, and holly. */
const fir = (from: P, via: P, to: P, count: number, length: number) => (
  <g key={String(to)}>
    <path d={`M${from}Q${via} ${to}`} strokeWidth={1.8} />
    {Array.from({ length: count }, (_, i) => {
      const t = 0.06 + (0.94 * i) / (count - 1), { p, angle } = bezier(from, via, to, t), l = length * (1 - t * 0.45)
      return [-0.85, 0.85, -0.35].map((a) => <path key={`${i}${a}`} d={`M${p.map(n)}L${n(p[0] + Math.cos(angle + a) * l)} ${n(p[1] + Math.sin(angle + a) * l)}`} strokeWidth={0.9} />)
    })}
  </g>
)
const Holly = ({ at, turn }: { at: P; turn: number }) => (
  <g transform={`translate(${at}) rotate(${turn})`}>
    <path d="M0 0C-3 -8 -9 -9 -15 -9C-11 -15 -12 -20 -18 -25C-11 -26 -10 -32 -14 -40C-7 -39 -3 -44 0 -54C3 -44 7 -39 14 -40C10 -32 11 -26 18 -25C12 -20 11 -15 15 -9C9 -9 3 -8 0 0Z" fill="var(--color-paper)" /><path d="M0 0C-3 -8 -9 -9 -15 -9C-11 -15 -12 -20 -18 -25C-11 -26 -10 -32 -14 -40C-7 -39 -3 -44 0 -54C3 -44 7 -39 14 -40C10 -32 11 -26 18 -25C12 -20 11 -15 15 -9C9 -9 3 -8 0 0Z" fill="currentColor" fillOpacity={0.24} />
    <path d="M0 0V-46M0 -12L-8 -15M0 -12L8 -15M0 -25L-9 -29M0 -25L9 -29" strokeWidth={0.6} />
  </g>
)
const Fir = frame(
  <>
    {fir([116, 92], [84, 112], [28, 176], 24, 26)}{fir([124, 92], [156, 112], [212, 176], 24, 26)}{fir([120, 92], [112, 150], [84, 214], 22, 24)}{fir([120, 92], [130, 150], [162, 212], 22, 24)}
    <g transform="translate(120 118)">
      <path d="M0 0C-24 4 -26 40 -18 62C-12 78 -6 86 0 92C6 86 12 78 18 62C26 40 24 4 0 0Z" fill="var(--color-paper)" />
      {[10, 24, 38, 52, 66].map((y, row) => { const half = [16, 20, 19, 15, 9][row]!, w = half / 1.5; return [-1, 0, 1].map((k) => <path key={`${y}${k}`} d={`M${n(k * w - w * 0.75)} ${y}Q${n(k * w)} ${y + 20} ${n(k * w + w * 0.75)} ${y}`} fill="currentColor" fillOpacity={0.2} />) })}
    </g>
    <Holly at={[112, 98]} turn={-62} /><Holly at={[128, 98]} turn={62} /><Holly at={[120, 92]} turn={0} />
    {([[112, 100], [126, 98], [119, 110]] as P[]).map((c) => <g key={String(c)}><circle cx={c[0]} cy={c[1]} r={7.500} fill="var(--color-paper)" /><circle cx={c[0]} cy={c[1]} r={7.500} fill="currentColor" fillOpacity={0.45} /><path d={`M${c[0] - 3} ${c[1] - 3}l1.500 -1.500`} /></g>)}
  </>,
)

export const ILLUSTRATIONS = {
  snowdrops: Snowdrops, willow: PussyWillow, daffodils: Daffodils, cherry: Cherry, lily: LilyOfTheValley, poppies: Poppies,
  lavender: Lavender, sunflower: Sunflower, wheat: Wheat, oak: Oak, rosehips: RoseHips, fir: Fir,
}
