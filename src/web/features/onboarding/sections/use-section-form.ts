import { useNavigate } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-form'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { Application, SectionName } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { nextIncompleteStep } from '../section-list'
import { useSectionSave, type SectionSave } from './use-section-save'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField } from '@/web/components/form-context'
import { useToggle } from '@/web/lib/use-toggle'

/** A section's answers and rules. A module-level constant, so the hooks see the same functions every render. */
export type SectionRules<Answers, Field extends string> = {
  section: SectionName
  savedOf: (application: Application) => Answers
  applicable: (answers: Answers) => Answers
  changed: (on: Answers, saved: Answers) => string[]
  send: (id: string, answers: Answers) => Promise<Application>
  /** What the answers still need before the section is complete. */
  problems: (answers: Answers) => FieldProblem<Field>[]
}

export type SectionLeave = {
  busy: boolean
  toOverview: () => Promise<void>
  toNextSection: () => Promise<void>
}

/** What a section page shares with its frame and error summary; the answers themselves live in its form. */
type SectionState<Answers, Field extends string> = {
  application: Application
  section: SectionName
  /** The answers on screen, as the form holds them. */
  answers: Answers
  save: SectionSave
  leave: SectionLeave
  /** What to fix, once "Save and continue" has found something; empty until then. */
  problems: FieldProblem<Field>[]
  /** The error summary, which takes focus when it appears. */
  summaryRef: React.RefObject<HTMLElement | null>
}

/** Opens the next section that isn't complete, or the overview once they all are. */
export function useOpenNext(application: Application, section: SectionName) {
  const navigate = useNavigate()
  const params = { appId: application.id }

  // Just saved, so there is nothing for the leave dialog to ask about.
  return (saved: Application) => {
    const step = nextIncompleteStep(saved.sections, section)
    if (step) return navigate({ to: '/onboarding/$appId/$step', params: { ...params, step }, ignoreBlocker: true })

    return navigate({ to: '/onboarding/$appId', params, ignoreBlocker: true })
  }
}

/**
 * The footer buttons: save, then go to the overview, or on to what comes next. `next` decides whether the page may
 * move on (People checks its ownership; a form section submits its form) and opens the next page if so.
 */
export function useLeaveAfterSaving(
  application: Application,
  save: SectionSave,
  next: (saved: Application) => Promise<void> | void,
): SectionLeave {
  const navigate = useNavigate()
  const [busy, busyState] = useToggle()

  async function saveThen(go: (saved: Application) => Promise<void> | void) {
    busyState.on()
    try {
      await go(await save.flush())
    } catch {
      toast.error('We couldn’t save your answers. Try again.')
    } finally {
      busyState.off()
    }
  }

  // Just saved, so there is nothing for the leave dialog to ask about.
  const openOverview = () =>
    navigate({ to: '/onboarding/$appId', params: { appId: application.id }, ignoreBlocker: true })

  return { busy, toOverview: () => saveThen(openOverview), toNextSection: () => saveThen(next) }
}

/**
 * A section page as a TanStack Form: the form holds the answers, and its validator is the section's domain rule,
 * the one the API runs. "Save and continue" submits it, so the page moves on only once the rule passes;
 * until then the form says what each field needs, and the summary lists it all.
 */
export function useSectionForm<Answers, Field extends string>(
  application: Application,
  rules: SectionRules<Answers, Field>,
) {
  const openNext = useOpenNext(application, rules.section)
  const summaryRef = useRef<HTMLElement>(null)
  const form = useAppForm({
    defaultValues: rules.savedOf(application),
    onSubmitMeta: { saved: application },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => errorsByField(rules.problems(rules.applicable(value))) },
    onSubmit: ({ meta }) => openNext(meta.saved),
  })
  const answers = useStore(form.store, (state) => state.values)
  const attempts = useStore(form.store, (state) => state.submissionAttempts)
  const save = useSectionSave(application, answers, rules)
  const problems = attempts > 0 ? rules.problems(rules.applicable(answers)) : []
  const stuck = problems.length > 0

  useEffect(() => {
    // Each "Save and continue" that finds something takes the client to the summary of what to fix.
    if (stuck) summaryRef.current?.focus()
  }, [attempts, stuck])

  const section: SectionState<Answers, Field> = {
    application,
    section: rules.section,
    answers,
    save,
    leave: useLeaveAfterSaving(application, save, (saved) => form.handleSubmit({ saved })),
    problems,
    summaryRef,
  }

  return { form, section }
}
