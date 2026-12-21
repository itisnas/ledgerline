import { PASSWORD_MIN_LENGTH } from '@/api/contract'

export type PasswordStrength = 'Weak' | 'Fair' | 'Good' | 'Strong'

/** By points scored: none or one is Weak, four is Strong. */
const BY_SCORE: PasswordStrength[] = ['Weak', 'Weak', 'Fair', 'Good', 'Strong']

/** One point each for: long enough, long, letters and digits, a symbol. Null while empty. */
export function passwordStrength(password: string): PasswordStrength | null {
  if (!password) return null
  const checks = [
    password.length >= PASSWORD_MIN_LENGTH,
    password.length >= 12,
    /[a-z]/i.test(password) && /\d/.test(password),
    /[^a-z\d]/i.test(password),
  ]
  return BY_SCORE[checks.filter(Boolean).length]
}
