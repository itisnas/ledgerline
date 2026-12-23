import { plural } from '@/web/lib/format'

/** "1 field changed", or "Nothing changed" for a resubmission that changed nothing. */
export const fieldsChanged = (count: number) => (count ? `${plural(count, 'field')} changed` : 'Nothing changed')
