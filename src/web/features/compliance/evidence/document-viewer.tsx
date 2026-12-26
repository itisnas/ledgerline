import type { UploadedDocument } from '@/contract'
import { formatDate, formatFileSize } from '@/web/lib/format'
import { datedPart } from '../case-copy'

/** Bars where the text would be: the mock keeps no file contents (canvas CmpEvidence `.docpage`). */
const PAGE_LINES = ['w-2/5 h-2.5 bg-control', 'w-[70%]', 'w-[55%]', 'w-[90%]', 'w-[84%]', 'w-[88%]', 'w-[60%]']

/** "Uploaded 18/11/26 · 1.1 MB · dated 02/09/26" */
function documentLine(document: UploadedDocument) {
  return [`Uploaded ${formatDate(document.uploadedAt)}`, formatFileSize(document.size), ...datedPart(document)].join(
    ' · ',
  )
}

export function DocumentViewer({ document }: { document: UploadedDocument }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div
        role="img"
        aria-label={`Placeholder first page of ${document.name}`}
        className="flex aspect-[1/1.32] flex-col gap-1.75 rounded-md border border-line bg-surface p-5.5"
      >
        {PAGE_LINES.map((line) => (
          <i key={line} className={`block h-1.5 rounded-bar bg-line ${line}`} />
        ))}
      </div>
      <span className="flex flex-col">
        <span className="text-table font-medium">{document.name}</span>
        <span className="text-caption text-ink-muted">{documentLine(document)}</span>
      </span>
    </div>
  )
}
