import { useState } from 'react'
import { CollagePage } from '../../components/Collage'
import { ConfirmButton, Dialog, Field } from '../../components/Dialog'
import { Loadable } from '../../components/Loadable'
import { PhotoUploader } from '../../components/PhotoUploader'
import { StoredImage } from '../../components/StoredImage'
import { store, useRows } from '../../data/hooks'
import { autoPlace } from '../../lib/collage'
import { removeFiles, type StoredPicture } from '../../lib/images'

export function VisionBoard({ side }: { side: 0 | 1 }) {
  const images = useRows('vision_images')
  const [adding, setAdding] = useState(false)
  const [openId, setOpen] = useState<string | null>(null)
  const open = images.rows.find((i) => i.id === openId)

  const place = (pictures: StoredPicture[]) => {
    const layouts = autoPlace(pictures, store.select('vision_images', []))
    pictures.forEach((p, i) => store.create('vision_images', { id: crypto.randomUUID(), caption: '', ...p, ...layouts[i]! }))
  }

  return (
    <Loadable of={[images]}>
      <CollagePage name="vision" side={side} title="Vision board" items={images.rows.map((i) => ({ ...i, alt: i.caption || 'picture without a caption' }))}
        empty="Pictures of what you are moving towards."
        add={<button className="btn-quiet" onClick={() => setAdding(true)}>Add pictures</button>}
        onChange={(id, patch) => store.save('vision_images', { id }, patch)} onOpen={setOpen} />
      {adding && (
        <Dialog title="Add pictures" onClose={() => setAdding(false)}>
          <PhotoUploader area="vision" multiple label="Choose pictures, or drop them here" onUploaded={place} />
          <p className="mt-3 text-ink-soft">They are placed on the board as they arrive. Open one to give it a caption.</p>
          <button className="btn mt-5" onClick={() => setAdding(false)}>Done</button>
        </Dialog>
      )}
      {open && (
        <Dialog title="Vision board picture" onClose={() => setOpen(null)}>
          <StoredImage path={open.path} alt={open.caption || 'Picture'} className="mx-auto mb-4 max-h-[52dvh] max-w-full object-contain" />
          <Field label="Caption"><input className="field" maxLength={120} value={open.caption} onChange={(e) => store.save('vision_images', { id: open.id }, { caption: e.target.value }, { typing: true })} /></Field>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button className="btn" onClick={() => setOpen(null)}>Done</button>
            <ConfirmButton label="Delete picture" question="Delete this picture?" onConfirm={() => {
              setOpen(null)
              store.remove('vision_images', { id: open.id })
              void store.flush().then(() => removeFiles([open.path]), () => undefined)
            }} />
          </div>
        </Dialog>
      )}
    </Loadable>
  )
}
