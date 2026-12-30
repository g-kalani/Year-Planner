import { useEffect } from 'react'
import { useAuth } from '../data/auth'
import { canChooseFolder, weeklyBackup } from '../data/autoBackup'
import { useShared } from '../data/hooks'
import { isDemo } from '../demo/mode'

/** Leaves the first minute of a visit to the pages themselves. */
const SETTLED = 30_000
const AGAIN = 6 * 3_600_000

/** True while the weekly backup waits for a click. */
export const useBackupAsks = () => useShared('backup/asks', false)

export function useWeeklyBackup() {
  const user = useAuth().session?.user.id
  const [, setAsks] = useBackupAsks()
  useEffect(() => {
    if (!user || isDemo() || !canChooseFolder()) return
    // A failure is not reported at once: the reminder on Today appears if no copy is made for two weeks.
    const run = () => { if (navigator.onLine) weeklyBackup(user).then((r) => setAsks(r === 'ask'), () => undefined) }
    const first = setTimeout(run, SETTLED), later = setInterval(run, AGAIN)
    return () => { clearTimeout(first); clearInterval(later) }
  }, [user])
}
