import { isDemo } from '../demo/mode'
import { store, useSaveState } from '../data/hooks'

export function SaveIndicator() {
  const state = useSaveState()
  if (state.kind === 'failed') {
    return (
      <div role="alert" className="flex items-center gap-x-3 text-[14px] text-alert">
        <span title={state.message} className="max-[1100px]:sr-only">{state.message}</span>
        <span className="min-[1101px]:hidden">Not saved</span>
        <button className="btn-quiet text-[14px]" onClick={() => store.retry()}>Retry</button>
        <button className="btn-quiet text-[14px]" onClick={() => store.discardFailed()}>Undo it</button>
      </div>
    )
  }
  if (isDemo()) {
    return <span role="status" className="text-[14px] text-ink-soft" data-save-state={state.kind} title="This is the demo. Nothing you change here is saved.">Demo<span className="max-[759px]:sr-only">, changes are not saved</span></span>
  }
  return (
    <span role="status" className="text-[14px] text-ink-soft" data-save-state={state.kind}>
      {state.kind === 'saving' ? 'Saving…' : state.kind === 'waiting' ? 'Waiting to save' : 'Saved'}
    </span>
  )
}
