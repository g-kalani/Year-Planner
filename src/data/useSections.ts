import { store, useRows } from './hooks'

/** Which parts of the pages the owner wants to see. */
export function useSections() {
  const query = useRows('settings')
  const settings = query.rows[0]
  const hidden = settings?.hidden_sections ?? []
  return {
    query,
    isHidden: (id: string) => hidden.includes(id),
    /** A part with something written in it is always shown, so hiding can never make writing disappear. */
    shows: (id: string, written: unknown = false) => Boolean(written) || !hidden.includes(id),
    setHidden(id: string, hide: boolean) {
      if (settings) store.save('settings', { user_id: settings.user_id }, { hidden_sections: hide ? [...hidden, id] : hidden.filter((h) => h !== id) })
    },
  }
}
