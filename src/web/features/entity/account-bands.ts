/** Each account's colour, in the order they opened (canvas `.acct.b1`…`.b4`). */
const BANDS = ['bg-band-1', 'bg-band-2', 'bg-band-3', 'bg-band-4']

/** The colour of the account at this place in its entity's list. */
export const bandOf = (index: number) => BANDS[index % BANDS.length]
