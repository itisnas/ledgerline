import { useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { Entity, PayeeSummary } from '@/contract'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, summaryQuery } from '@/web/api/entities'
import { PageHeader } from '@/web/components/page-header'
import { plural } from '@/web/lib/format'
import { AddPayee } from './add-payee'
import { NoPayees } from './no-payees'
import { PayeesPanel } from './payees-panel'
import type { PayeesSearch } from './payees-search'
import { SamplePayees } from './sample-payees'

/** In the caption's place with no payees to count, so the page below never moves. */
const NO_COUNT = 'The people and businesses you pay'

/** "12 payees in 9 countries" (canvas Payees). */
function captionOf({ total, countries }: PayeeSummary) {
  if (!total) return NO_COUNT

  return `${plural(total, 'payee')} in ${countries.length === 1 ? '1 country' : `${countries.length} countries`}`
}

function PayeesHeader({ caption }: { caption: string }) {
  return (
    <PageHeader
      title="Payees"
      subtitle={caption}
      actions={
        <AddPayee>
          <Plus aria-hidden="true" className="size-4" />
          Add payee
        </AddPayee>
      }
    />
  )
}

interface PayeesPageProps {
  entityId: string
  search: PayeesSearch
  onSearch: (change: PayeesSearch) => void
}

/** A live entity's payees under how many there are, or a way to add the first one. */
function SavedPayees({ entity, search, onSearch }: Omit<PayeesPageProps, 'entityId'> & { entity: Entity }) {
  // Critical data, loaded by the entity's layout: the caption is right in the first frame.
  const { data: summary } = useSuspenseQuery(summaryQuery(entity.id))

  return (
    <>
      <PayeesHeader caption={captionOf(summary.payees)} />
      {summary.payees.total ? (
        <PayeesPanel entityId={entity.id} search={search} onSearch={onSearch} />
      ) : (
        <NoPayees entity={entity} />
      )}
    </>
  )
}

/** Everyone an entity has saved to pay (canvas Payees). */
export function PayeesPage({ entityId, search, onSearch }: PayeesPageProps) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find(({ id }) => id === entityId)
  if (!entity) throw notFound()

  if (isInPreview(entity)) {
    return (
      <>
        <PayeesHeader caption={NO_COUNT} />
        <SamplePayees entityId={entityId} />
      </>
    )
  }

  return <SavedPayees entity={entity} search={search} onSearch={onSearch} />
}
