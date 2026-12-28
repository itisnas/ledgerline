import { Skeleton } from '@/web/components/skeleton'
import { times } from '@/web/lib/utils'
import { ROLE_HIDDEN, TableHead } from './entities-table'

/** Rows in the skeleton: as many as a fresh demo shows, so the usual first load doesn't shift. */
const SKELETON_ROWS = 15

export function EntitiesSkeleton() {
  return (
    <div aria-hidden="true" className="table-area entities-scroll overflow-hidden">
      <table className="entities-table">
        <TableHead />
        <tbody>
          {times(SKELETON_ROWS).map((i) => (
            <tr key={i} className="entities-row">
              <th className="entities-name">
                <span className="flex items-center gap-2.5 ps-6">
                  <Skeleton className="size-4" />
                  <Skeleton className="h-3.5 w-28" />
                </span>
              </th>
              <td>
                <Skeleton className="h-3.5 w-16" />
              </td>
              <td>
                <Skeleton className="h-5.5 w-16 rounded-full" />
              </td>
              <td>
                <Skeleton className="h-3.5 w-6" />
              </td>
              <td className={ROLE_HIDDEN}>
                <Skeleton className="h-5.5 w-24 rounded-full" />
              </td>
              <td>
                <Skeleton className="h-3.5 w-14" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
