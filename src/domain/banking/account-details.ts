/** Ledgerline's (fictional) bank code and sort code, as the canvas's IBANs have them. */
const BANK = 'LDGR'
const SORT_CODE = '401234'

/** Letters as numbers (A is 10, Z is 35), then mod 97, as ISO 13616 checks an IBAN. */
function mod97(text: string) {
  const digits = [...text].map((char) => (/[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char)).join('')

  return Number(BigInt(digits) % 97n)
}

/** A UK IBAN for one of Ledgerline's account numbers, grouped in fours: "GB71 LDGR 4012 3456 7911 08". */
export function ukIban(accountNumber: number) {
  const bban = `${BANK}${SORT_CODE}${String(accountNumber).padStart(8, '0')}`
  const check = String(98 - mod97(`${bban}GB00`)).padStart(2, '0')

  return `GB${check}${bban}`.replace(/(.{4})/g, '$1 ').trim()
}

/** Ledgerline's (fictional) SWIFT/BIC, the same for every account (canvas EntityDash). */
export const BIC = 'LDGRGB2L'

/** Where every Ledgerline account is held, as payers' banks ask for it (canvas AccountDetail). */
export const BANK_NAME = 'Ledgerline Payments Ltd'
export const BANK_ADDRESS = '1 Ledger Yard, London EC2A 4NE, United Kingdom'

/** A UK IBAN without its spaces: country, check digits, bank code, then the sort code and account number. */
const compact = (iban: string) => iban.replaceAll(' ', '')

/** "40-12-34", from the six digits after the bank code. */
export const sortCodeOf = (iban: string) =>
  compact(iban)
    .slice(8, 14)
    .replace(/(\d\d)(?=\d)/g, '$1-')

/** The account number: what follows the sort code. */
export const accountNumberOf = (iban: string) => compact(iban).slice(14)
