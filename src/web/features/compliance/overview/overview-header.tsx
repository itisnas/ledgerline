import { useSuspenseQuery } from '@tanstack/react-query'
import { STAFF_TITLE_LABEL } from '@/web/lib/staff-title'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { meQuery } from '@/web/api/session'
import { buttonVariants } from '@/web/components/button-variants'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useBoundField } from '@/web/components/form-context'
import { PageHeader } from '@/web/components/page-header'
import { SearchInput } from '@/web/components/search-input'
import { formatLongDate } from '@/web/lib/format'

const SEARCH_LABEL = 'Search applications by name or ID'

/** The search field bound to its form field. The search takes any text, so it has no error to show. */
function BoundSearch() {
  const { name, value, onChange, onBlur } = useBoundField<string>()

  return (
    <SearchInput
      name={name}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      aria-label={SEARCH_LABEL}
      placeholder={SEARCH_LABEL}
      className="w-80"
    />
  )
}

/** Any text: the queue finds what matches. */
const SearchFields = z.object({ q: z.string() })

/** Searching opens the queue on what matches; an empty search opens it as it is. */
function QueueSearchForm() {
  const navigate = useNavigate()
  const form = useAppForm({
    defaultValues: { q: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SearchFields },
    onSubmit: ({ value }) => {
      const q = value.q.trim()

      return navigate({ to: '/compliance/applications', search: q ? { q } : {} })
    },
  })

  return (
    <div role="search">
      <form.AppForm>
        <form.Form>
          <form.AppField name="q">{() => <BoundSearch />}</form.AppField>
        </form.Form>
      </form.AppForm>
    </div>
  )
}

export function OverviewHeader() {
  const me = useSuspenseQuery(meQuery()).data
  // Read once, so the heading's day holds still while the page re-renders.
  const [today] = useState(() => new Date())

  const actions = (
    <div className="flex items-center gap-2">
      <QueueSearchForm />
      <Link to="/compliance/applications" className={buttonVariants()}>
        Open the queue
      </Link>
    </div>
  )

  return (
    <PageHeader
      title="Overview"
      subtitle={`${formatLongDate(today)} · ${[me.name, me.title && STAFF_TITLE_LABEL[me.title]].filter(Boolean).join(', ')}`}
      actions={actions}
    />
  )
}
