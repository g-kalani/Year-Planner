import { useEffect, useRef, type RefObject } from 'react'

/** Where pages scroll, brings today into view once, when the page opens. Moves nothing that can be seen already. */
export function useShowToday(inside: RefObject<HTMLElement | null>, selector: string, ready: boolean) {
  const done = useRef(false)
  useEffect(() => {
    if (!ready || done.current) return
    done.current = true
    const row = inside.current?.querySelector<HTMLElement>(selector)
    const box = row?.closest<HTMLElement>('.page-scroll')
    if (!row || !box) return
    // Measured in the layout, because a page that is still turning looks foreshortened.
    let top = 0
    for (let e: HTMLElement | null = row; e && e !== box; e = e.offsetParent as HTMLElement | null) top += e.offsetTop
    if (top + row.offsetHeight > box.clientHeight) box.scrollTop = top - box.clientHeight / 3
  }, [ready])
}
