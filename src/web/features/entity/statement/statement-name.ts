import type { Currency } from '@/contract'

type NameParts = { account: string; month: string; currency?: Currency; soFar: boolean }

/** The file's name without its ending, e.g. "statement-vendors-2026-11"; a part of a month, or of an account, says so. */
export function statementName({ account, month, currency, soFar }: NameParts) {
  const name = account.toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, '-')
  const parts = ['statement', name, month, currency?.toLowerCase(), soFar && 'so-far']

  return parts.filter(Boolean).join('-')
}
