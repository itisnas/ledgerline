import { expect, it, onTestFinished, vi } from 'vitest'
import { csvOf, downloadCsv } from './csv'

it.each([
  ['=HYPERLINK("https://evil.example")', `"'=HYPERLINK(""https://evil.example"")"`],
  ['+SUM(A1:A9)', "'+SUM(A1:A9)"],
  ['-2+cmd|calc', "'-2+cmd|calc"],
  ['@SUM(A1:A9)', "'@SUM(A1:A9)"],
  ['\t=1+1', "'\t=1+1"],
  ['\r=1+1', `"'\r=1+1"`],
  ['\n=1+1', `"'\n=1+1"`],
])('saves %j as text, so a spreadsheet never runs it', (value, saved) => {
  // Act
  const csv = csvOf([[value]])

  // Assert
  expect(csv).toBe(saved)
})

it.each(['-50000.00', '#01', '+44 20 7946 0958', 'GB29 NWBK 6016 1331 9268 19'])('saves %j as it is', (value) => {
  // Act
  const csv = csvOf([[value]])

  // Assert
  expect(csv).toBe(value)
})

it('marks the file as UTF-8, or Excel garbles accents and masked accounts', async () => {
  // Arrange
  onTestFinished(() => void vi.restoreAllMocks())
  const made = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download')
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue()

  // Act
  downloadCsv('payees.csv', 'Atelier Rivière SARL,FR76 ••••0189')

  // Assert: UTF-8's byte order mark comes first.
  const file = made.mock.calls[0][0]
  if (!(file instanceof Blob)) throw new Error('No file was made')
  expect([...new Uint8Array(await file.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
})
