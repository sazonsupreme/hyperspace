import { TableSkeleton } from '@/modules/table-states'

/** Shown while the catalog loads, such as when the partner system is slow. */
export default function ItemsLoading() {
  return <TableSkeleton rows={5} columns={4} />
}
