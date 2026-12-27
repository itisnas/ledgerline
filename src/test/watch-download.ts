import { onTestFinished, vi } from 'vitest'

/** Catches the file the browser is handed to save, instead of saving it: its name and its rows, once asked. */
export function watchDownload() {
  onTestFinished(() => void vi.restoreAllMocks())

  const saved: { name: string; file: Blob }[] = []
  let made = new Blob()
  vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
    if (file instanceof Blob) made = file

    return 'blob:download'
  })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(this: HTMLAnchorElement) {
    saved.push({ name: this.download, file: made })
  })

  return async () => ({ name: saved[0]?.name, rows: (await saved[0]?.file.text())?.split('\r\n') })
}
