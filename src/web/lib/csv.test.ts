import { expect, it } from 'vitest'
import { csvOf } from './csv'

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
