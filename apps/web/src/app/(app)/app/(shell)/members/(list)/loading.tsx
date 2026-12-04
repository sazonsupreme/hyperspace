import { TableSkeleton } from '@/modules/table-states'

/**
 * Shown while the members load, such as when the insights system is slow.
 * It sits in a route group with the list alone: a loading file starts the
 * answer early, and the profile page next door needs to be able to answer 404.
 */
export default function MembersLoading() {
  return <TableSkeleton rows={10} columns={6} />
}
