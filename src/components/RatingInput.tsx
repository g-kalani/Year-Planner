const star = 'M10 2.500l2.3 4.9 5.2.7-3.8 3.7.9 5.300L10 14.6 5.4 17.100l.9-5.300L2.5 8.100l5.2-.7z'

export const Stars = ({ rating }: { rating: number | null }) =>
  rating ? (
    <span role="img" aria-label={`${rating} out of 5`} className="inline-flex text-brown">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 20 20" width={14} height={14} aria-hidden="true"><path d={star} fill={n <= rating ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1} /></svg>
      ))}
    </span>
  ) : null

export function RatingInput({ value, onChange }: { value: number | null; onChange(v: number | null): void }) {
  return (
    <fieldset>
      <legend className="label">Rating</legend>
      <div className="flex items-center text-brown">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer p-1 has-focus-visible:outline-2 has-focus-visible:outline-ink">
            <input type="radio" name="rating" className="sr-only" checked={value === n} onChange={() => onChange(n)} aria-label={`${n} out of 5`} />
            <svg viewBox="0 0 20 20" width={24} height={24} aria-hidden="true"><path d={star} fill={value && n <= value ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1} /></svg>
          </label>
        ))}
        {value !== null && <button type="button" className="btn-quiet ml-3" onClick={() => onChange(null)}>Clear</button>}
      </div>
    </fieldset>
  )
}
