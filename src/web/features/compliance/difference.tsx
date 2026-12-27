import { Check } from 'lucide-react'

interface DifferenceProps {
  label: string
  ours: [string, string]
  theirs: [string, string]
}

/** One answer that doesn't match its evidence: ours, then theirs in danger (canvas `.diff`). */
export function Difference({ label, ours: [oursLabel, ours], theirs: [theirsLabel, theirs] }: DifferenceProps) {
  return (
    <div role="group" aria-label={label} className="evidence-diff">
      <span className="text-table font-semibold">{label}</span>
      <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-1 text-table">
        <dt className="text-ink-muted">{oursLabel}</dt>
        <dd>{ours}</dd>
        <dt className="text-ink-muted">{theirsLabel}</dt>
        <dd className="font-semibold text-danger">{theirs}</dd>
      </dl>
    </div>
  )
}

interface MatchProps {
  label: string
  value: string
  mono?: boolean
}

/** One answer that matches its evidence (canvas `.same`). */
export function Match({ label, value, mono }: MatchProps) {
  return (
    <li className="evidence-match">
      <Check aria-hidden="true" className="size-3.5 text-success" />
      <span className="text-ink-muted">{label}</span>
      <span className={mono ? 'font-mono' : undefined}>{value}</span>
    </li>
  )
}
