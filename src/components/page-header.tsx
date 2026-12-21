/** The page title row every shell page starts with (canvas `.ph`). */
export function PageHeader({ title }: { title: string }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{title}</h1>
    </div>
  )
}
