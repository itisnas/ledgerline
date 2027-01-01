import { ROLE, ROLES, type Role } from '@/contract'
import { ROLE_LABEL } from '@/domain/banking/access'
import { useId, useState } from 'react'
import { FieldError } from '@/web/components/field'
import { Segmented } from '@/web/components/segmented'
import {
  SegmentTabsList,
  SegmentTabsTrigger,
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/web/components/tabs'
import { Box } from './control-box'
import { LABEL } from './shared'

const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role] }))

interface SegmentedDemoProps {
  label: string
  initial?: Role
  error?: string
}

function SegmentedDemo({ label, initial, error }: SegmentedDemoProps) {
  const [role, setRole] = useState(initial)
  const errorId = useId()

  return (
    <>
      <Segmented
        label={label}
        value={role}
        options={ROLE_OPTIONS}
        onChange={setRole}
        describedBy={error && errorId}
        className="self-start"
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </>
  )
}

const PAYMENT_TABS = [
  { value: 'all', label: 'All', count: 26 },
  { value: 'awaiting', label: 'Awaiting approval', count: 5 },
  { value: 'drafts', label: 'Drafts', count: 2 },
]

export function Switchers() {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
      <Box title="Segmented control">
        <SegmentedDemo label="Role" initial={ROLE.administrator} />
        <span className={LABEL}>Nothing chosen, with its error</span>
        <SegmentedDemo label="Role, error" error="Choose a role" />
      </Box>
      <Box title="Tabs">
        <Tabs defaultValue="all">
          <TabsList aria-label="Tabs">
            {PAYMENT_TABS.map(({ value, label, count }) => (
              <TabsTrigger key={value} value={value} data-demo-focus={value === 'drafts' ? '' : undefined}>
                {label} <TabCount count={count} />
              </TabsTrigger>
            ))}
          </TabsList>
          {PAYMENT_TABS.map(({ value, label }) => (
            <TabsContent key={value} value={value} className="text-table text-ink-muted">
              {label}: the arrow keys move between tabs. Drafts shows focus.
            </TabsContent>
          ))}
        </Tabs>
      </Box>
      <Box title="Tabs as segments">
        <Tabs defaultValue="local">
          <SegmentTabsList aria-label="Tabs as segments" className="self-start">
            <SegmentTabsTrigger value="local">Local (UK)</SegmentTabsTrigger>
            <SegmentTabsTrigger value="international" data-demo-focus="">
              International
            </SegmentTabsTrigger>
          </SegmentTabsList>
          <TabsContent value="local" className="text-table text-ink-muted">
            Account number and sort code.
          </TabsContent>
          <TabsContent value="international" className="text-table text-ink-muted">
            IBAN and SWIFT/BIC.
          </TabsContent>
        </Tabs>
      </Box>
    </div>
  )
}
