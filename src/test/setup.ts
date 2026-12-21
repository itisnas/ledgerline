import { cleanup } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach } from 'vitest'

afterEach(cleanup)

// jsdom has no layout or canvas, so contrast results are meaningless here; contrast is checked in a real browser.
axe.configure({ rules: [{ id: 'color-contrast', enabled: false }] })
