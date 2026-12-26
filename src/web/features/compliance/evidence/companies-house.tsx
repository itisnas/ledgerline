import type { CaseFile, RegisteredCompany } from '@/contract'
import { plural } from '@/web/lib/format'
import { comparisons, differencesOf } from './comparisons'
import { Difference, Match } from '../difference'

export function CompaniesHouse({ file, register }: { file: CaseFile; register: RegisteredCompany }) {
  const differences = differencesOf(file, register)
  const matches = comparisons(file, register).filter((row) => row.application === row.register)

  return (
    <div className="flex flex-col gap-4 px-5 py-4">
      {differences.length > 0 && (
        <>
          <p className="evidence-heading">{plural(differences.length, 'difference')}</p>
          {differences.map((row) => (
            <Difference
              key={row.label}
              label={row.label}
              ours={['Application', row.application]}
              theirs={['Companies House', row.register]}
            />
          ))}
        </>
      )}
      {/* The canvas's own wording: "5 match". */}
      <p className="evidence-heading">{`${matches.length} match`}</p>
      <ul className="flex flex-col">
        {matches.map((row) => (
          <Match key={row.label} label={row.label} value={row.register} mono={row.mono} />
        ))}
      </ul>
    </div>
  )
}
