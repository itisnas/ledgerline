import { useNavigate } from '@tanstack/react-router'
import { Building2, Info, Landmark, PieChart, User, Users, Wallet, type LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { BusinessKind, type Application, type EntityTypeAnswers } from '@/api/contract'
import { RadioCard, RadioCards } from '@/components/radio-cards'
import { formatSavedAt } from '@/lib/format'
import { nextIncompleteStep } from '@/lib/sections'
import { FundFields, LicenceFields } from './entity-type-fields'
import { LeaveDialog } from './leave-dialog'
import { SectionFrame } from './section-frame'
import { useEntityTypeSave, type SectionSave } from './use-entity-type-save'

/** The radio cards, in the canvas's order and words. */
const BUSINESSES: { value: BusinessKind; description: string; icon: LucideIcon }[] = [
  { value: 'Private limited company', description: 'A company limited by shares and registered at Companies House.', icon: Building2 },
  { value: 'Public limited company', description: 'A plc whose shares can be offered to the public.', icon: Landmark },
  { value: 'LLP or partnership', description: 'Two or more partners running the business together.', icon: Users },
  { value: 'Sole trader', description: 'You run the business on your own, in your own name.', icon: User },
  { value: 'Fintech', description: 'You hold or move money for your own clients and need segregated accounts.', icon: Wallet },
  { value: 'Fund or holding company', description: 'You hold investments or own other companies.', icon: PieChart },
]

/** Section 1: what kind of business it is, which decides what the later sections ask. */
export function EntityTypeSection({ application }: { application: Application }) {
  const [answers, setAnswers] = useState(application.entityType)
  const save = useEntityTypeSave(application, answers)
  const leave = useLeaveAfterSaving(application, save)
  const update = (change: EntityTypeAnswers) => setAnswers((current) => ({ ...current, ...change }))

  return (
    <SectionFrame
      application={application}
      section="Entity type"
      intro="Tell us what kind of business you are, so we ask only what applies to you."
      aside={<WhyWeAsk />}
      saveState={saveStateOf(save)}
      busy={leave.busy}
      onSaveAndExit={() => void leave.toOverview()}
      onSaveAndContinue={() => void leave.toNextSection()}
    >
      <BusinessChoice entityName={application.entityName} value={answers.business} onChange={(business) => update({ business })} />
      {answers.business === 'Fintech' && <LicenceFields entityName={application.entityName} answers={answers} onChange={update} />}
      {answers.business === 'Fund or holding company' && <FundFields entityName={application.entityName} answers={answers} onChange={update} />}
      <p className="info-banner">
        <Info aria-hidden="true" className="size-4 shrink-0 text-info" />
        Changing this later resets the sections that depend on it, such as People and Documents.
      </p>
      <LeaveDialog section="Entity type" unsaved={save.unsaved} save={save.flush} />
    </SectionFrame>
  )
}

/** The footer's words for where saving has got to. */
function saveStateOf(save: SectionSave) {
  if (save.saving) return 'Saving…'
  if (save.failed) return 'Couldn’t save your changes'
  return `Last saved ${formatSavedAt(save.saved.savedAt)}`
}

/** The footer buttons: save, then go to the overview or on to the next section that isn't complete. */
function useLeaveAfterSaving(application: Application, save: SectionSave) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const params = { appId: application.id }

  async function saveThen(go: (saved: Application) => Promise<void>) {
    setBusy(true)
    try {
      await go(await save.flush())
    } catch {
      toast.error('We couldn’t save your answers. Try again.')
    } finally {
      setBusy(false)
    }
  }

  // Just saved, so there is nothing for the leave dialog to ask about.
  const openOverview = () => navigate({ to: '/onboarding/$appId', params, ignoreBlocker: true })
  const openSection = (step: string) => navigate({ to: '/onboarding/$appId/$step', params: { ...params, step }, ignoreBlocker: true })

  return {
    busy,
    toOverview: () => saveThen(openOverview),
    toNextSection: () =>
      saveThen((saved) => {
        const step = nextIncompleteStep(saved.sections, 'Entity type')
        return step ? openSection(step) : openOverview()
      }),
  }
}

type BusinessChoiceProps = { entityName: string; value: BusinessKind | undefined; onChange: (business: BusinessKind) => void }

function BusinessChoice({ entityName, value, onChange }: BusinessChoiceProps) {
  const labelId = useId()
  return (
    <div className="flex flex-col gap-2.5">
      <p id={labelId} className="text-table font-medium">
        What kind of business is {entityName}?
      </p>
      <RadioCards aria-labelledby={labelId} value={value ?? null} onValueChange={(business) => onChange(BusinessKind.parse(business))}>
        {BUSINESSES.map((business) => (
          <RadioCard key={business.value} value={business.value} title={business.value} description={business.description} icon={business.icon} />
        ))}
      </RadioCards>
    </div>
  )
}

function WhyWeAsk() {
  const titleId = useId()
  return (
    <aside aria-labelledby={titleId} className="flex flex-col gap-2.5 rounded-[12px] border border-line p-4">
      <h2 id={titleId} className="text-card-title font-semibold">
        Why we ask
      </h2>
      <p className="text-table text-ink-muted">The type decides who counts as a person with significant control and which documents we need.</p>
      <p className="text-table text-ink-muted">Not sure? Your certificate of incorporation says which type you are.</p>
    </aside>
  )
}
