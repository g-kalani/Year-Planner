import { useRef, useState } from 'react'
import { uploadPicture, type Area, type StoredPicture } from '../lib/images'

interface PhotoUploaderProps {
  area: Area
  label: string
  multiple?: boolean
  onUploaded(pictures: StoredPicture[]): void
  onBusy?(busy: boolean): void
}

/** Choose or drop pictures. Each is prepared and uploaded on its own, so one bad file does not stop the others. */
export function PhotoUploader({ area, label, multiple = false, onUploaded, onBusy }: PhotoUploaderProps) {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [over, setOver] = useState(false)

  const take = async (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, multiple ? undefined : 1)
    if (!files.length || progress) return
    setErrors([])
    setProgress({ done: 0, of: files.length })
    onBusy?.(true)
    for (const [i, file] of files.entries()) {
      try {
        onUploaded([await uploadPicture(file, area)])
      } catch (e) {
        setErrors((all) => [...all, (e as Error).message])
      }
      setProgress({ done: i + 1, of: files.length })
    }
    setProgress(null)
    onBusy?.(false)
    if (input.current) input.current.value = ''
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} className="sr-only" tabIndex={-1} aria-label={label}
        onChange={(e) => void take(e.target.files)} />
      <button type="button" disabled={progress !== null} onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files) }}
        className={`w-full rounded-[2px] border border-dashed border-brown px-4 py-4 text-center transition-colors hover:bg-cream/50 ${over ? 'bg-cream' : ''}`}>
        {progress ? `Adding ${Math.min(progress.done + 1, progress.of)} of ${progress.of}…` : label}
      </button>
      {errors.length > 0 && <ul role="alert" className="mt-2 text-[15px] text-alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    </div>
  )
}
