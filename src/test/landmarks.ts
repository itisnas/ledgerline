import { screen, within } from '@testing-library/react'

export const mainNav = async () => within(await screen.findByRole('navigation', { name: 'Main' }))
export const breadcrumb = async () => (await screen.findByRole('navigation', { name: 'Breadcrumb' })).textContent
