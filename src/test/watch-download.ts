import { onTestFinished, vi } from 'vitest'

/** Catches the file the browser is handed to save, instead of saving it: its name and its rows, once it is there. */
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

  return async () => {
    const { name, file } = await vi.waitFor(() => {
      if (!saved.length) throw new Error('Nothing was saved')

      return saved[0]
    })

    return { name, rows: (await file.text()).split('\r\n') }
  }
}
