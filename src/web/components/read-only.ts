import { createContext } from 'react'

/**
 * True under a page whose answers can only be looked at. A disabled fieldset reaches native controls,
 * but Base UI's checkbox, radio groups and select only know they're disabled when told, so our wrappers read this.
 */
export const ReadOnly = createContext(false)
