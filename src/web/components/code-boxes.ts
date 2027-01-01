/** How many digits a code has, and so how many boxes. */
export const CODE_LENGTH = 6

/** One box, canvas board 0: 44px square, large digit; the active box gets FOCUS_RING's ring and border. */
export const CODE_BOX =
  'size-11 rounded-lg border border-control bg-surface text-section font-semibold tabular-nums first:rounded-lg last:rounded-lg data-[active=true]:border-primary-text data-[active=true]:ring-0 data-[active=true]:outline-2 data-[active=true]:outline-offset-2 data-[active=true]:outline-solid data-[active=true]:outline-primary-text'
