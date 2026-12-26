// Every column and a 200px description need 792px; a narrower card lets Reference go (canvas Transactions, `hide-md`).
export const REFERENCE_HIDDEN = '@max-[792px]:hidden'

// Description takes what the others leave and may wrap; the rest fit what they hold, a free-text reference truncating.
export const COLUMNS = [
  { header: 'Date', className: 'w-36' },
  { header: 'Description', className: '' },
  { header: 'Type', className: 'w-32' },
  { header: 'Reference', className: 'w-36', hide: REFERENCE_HIDDEN },
  { header: 'Amount', className: 'w-44 text-end' },
]
