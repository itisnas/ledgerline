import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { AuditLoading } from '@/web/features/compliance/audit/audit-loading'
import { AuditPage } from '@/web/features/compliance/audit/audit-page'
import { AuditSearch } from '@/web/features/compliance/audit/audit-search'

const route = getRouteApi('/_console/compliance/audit')

function Audit() {
  const navigate = route.useNavigate()

  // Each keystroke and filter replaces the address, so Back leaves the log rather than undoing a letter.
  return <AuditPage search={route.useSearch()} onSearch={(search) => void navigate({ search, replace: true })} />
}

export const Route = createFileRoute('/_console/compliance/audit')({
  staticData: { title: 'Audit log' },
  validateSearch: (search) => AuditSearch.parse(search),
  pendingComponent: AuditLoading,
  component: Audit,
})
