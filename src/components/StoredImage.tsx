import { useEffect, useState } from 'react'
import { pictureUrl } from '../lib/images'

export function StoredImage({ path, alt, className = '' }: { path: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string>()
  const [state, setState] = useState<'loading' | 'shown' | 'renewing' | 'failed'>('loading')

  useEffect(() => {
    let current = true
    setState('loading')
    pictureUrl(path).then((u) => current && setUrl(u), () => current && setState('failed'))
    return () => { current = false }
  }, [path])

  const retry = (first: boolean) => {
    setState(first ? 'renewing' : 'loading')
    pictureUrl(path, true).then(setUrl, () => setState('failed'))
  }

  if (state === 'failed') {
    return (
      <span className={`flex flex-col items-center justify-center bg-cream p-2 text-center text-[14px] ${className}`}>
        Picture unavailable
        <button type="button" className="btn-quiet" onClick={(e) => { e.stopPropagation(); retry(false) }}>Try again</button>
      </span>
    )
  }
  return (
    <img src={url} alt={alt} draggable={false} className={`bg-cream transition-opacity duration-150 ${state === 'shown' ? '' : 'opacity-60'} ${className}`}
      onLoad={() => setState('shown')}
      // The address may have expired: ask for a new one once before giving up.
      onError={() => (state === 'renewing' ? setState('failed') : retry(true))} />
  )
}
