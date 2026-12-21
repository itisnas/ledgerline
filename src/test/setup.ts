import { cleanup } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach } from 'vitest'

afterEach(cleanup)

// jsdom has no layout or canvas, so contrast results are meaningless here; contrast is checked in a real browser.
axe.configure({ rules: [{ id: 'color-contrast', enabled: false }] })

// jsdom has no layout, so it lacks elementFromPoint; input-otp (shadcn's InputOTP) calls it to spot password-manager badges.
document.elementFromPoint ??= () => null
