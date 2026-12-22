import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { Application, SectionName } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { nextIncompleteStep } from '@/web/lib/sections'
import { useSectionSave, type SectionSave } from './use-section-save'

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

type SectionForm<Answers, Field extends string> = {
  application: Application
  section: SectionName
  answers: Answers
  /** Merges a change into the answers on screen. */
  update: (change: Answers) => void
  save: SectionSave
  leave: SectionLeave
  /** What to fix, once "Save and continue" has found something; empty until then. */
  problems: FieldProblem<Field>[]
  /** The message for one field, while it needs fixing. */
  problemOf: (field: Field) => string | undefined
  /** The error summary, which takes focus when it appears. */
  summaryRef: React.RefObject<HTMLElement | null>
}

/** A section page's state: its answers, saved as they change, checked when the client asks to move on. */
export function useSectionForm<Answers, Field extends string>(application: Application, rules: SectionRules<Answers, Field>): SectionForm<Answers, Field> {
  const [answers, setAnswers] = useState(() => rules.savedOf(application))
  const save = useSectionSave(application, answers, rules)
  const [checked, setChecked] = useState(0)
  const summaryRef = useRef<HTMLElement>(null)
  const problems = checked > 0 ? rules.problems(rules.applicable(answers)) : []

  useEffect(() => {
    if (checked > 0) summaryRef.current?.focus()
  }, [checked])

  /** True when the answers still need something; then it shows what, and the client stays. */
  function stopForProblems() {
    if (rules.problems(rules.applicable(answers)).length === 0) return false

    setChecked((times) => times + 1)

    return true
  }

  return {
    application,
    section: rules.section,
    answers,
    update: (change) => setAnswers((current) => ({ ...current, ...change })),
    save,
    leave: useLeaveAfterSaving(application, rules.section, save, stopForProblems),
    problems,
    problemOf: (field) => problems.find((problem) => problem.field === field)?.message,
    summaryRef,
  }
}

export type SectionLeave = {
  busy: boolean
  toOverview: () => Promise<void>
  toNextSection: () => Promise<void>
}

/** The footer buttons: save, then go to the overview, or on to the next section that isn't complete if nothing needs fixing. */
export function useLeaveAfterSaving(application: Application, section: SectionName, save: SectionSave, stopForProblems: () => boolean): SectionLeave {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const params = { appId: application.id }

  async function saveThen(go: (saved: Application) => Promise<void> | void) {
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
        if (stopForProblems()) return

        const step = nextIncompleteStep(saved.sections, section)

        return step ? openSection(step) : openOverview()
      }),
  }
}
