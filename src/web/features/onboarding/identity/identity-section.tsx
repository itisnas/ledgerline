import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useId } from 'react'
import { apiClient } from '@/web/api/client'
import { meQuery } from '@/web/api/session'
import { endpoints, type Application, type IdentityAnswers, type IdentityCheck } from '@/contract'
import {
  applicableIdentity,
  changedIdentity,
  identityAnswersOf,
  identityProblems,
  identityRefusal,
  needsBack,
  type IdentityField,
} from '@/domain/onboarding/identity'
import { firstName } from '@/domain/names'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { initialsOf, sentenceList } from '@/web/lib/format'
import type { Status } from '@/web/lib/status'
import { DocumentChoice } from './document-choice'
import { SelfieCard } from './selfie-card'
import { SubmittedCard } from './submitted-card'
import { UploadCard } from './upload-card'
import { SectionFrame } from '../sections/section-frame'
import { useLiveApplication } from '../use-live-application'
import { useSectionForm, type SectionRules } from '../sections/use-section-form'
import { useStoreSavedApplication } from '../api'
import type { SectionSave } from '../sections/use-section-save'
import { WhyWeAsk } from '../sections/why-we-ask'
import { toastOnFailure } from '@/web/api/query-client'

/** How Verify your identity's answers are kept, checked and saved. */
const IDENTITY_RULES: SectionRules<IdentityAnswers, IdentityField> = {
  section: 'Verify your identity',
  savedOf: (application) => identityAnswersOf(application.identity),
  applicable: applicableIdentity,
  changed: changedIdentity,
  problems: identityProblems,
  send: (id, answers) => apiClient.send(endpoints.saveIdentity, answers, { params: { id } }),
}

/** The badge by your name for each check (canvas OnbS5Identity). */
const BADGE: Record<IdentityCheck, Status> = {
  'Not submitted': 'In progress',
  Submitted: 'Submitted',
  Verified: 'Verified',
  Failed: 'Failed',
}

/** "Upload the back of your licence and take your selfie first", from what's still missing. */
function submitReason(problems: { message: string }[]) {
  return `${sentenceList(problems.map(({ message }) => message))} first`
}

const useYou = () => useSuspenseQuery(meQuery()).data

/** You, as the board shows you above the check: your roles on this application, if you're named in People. */
function YouRow({ application }: { application: Application }) {
  const you = useYou()
  const named = application.people.find((person) => person.isYou)
  const roles = named && sentenceList(named.roles)
  const caption = roles ? `${roles} at ${application.entityName} · ${you.email}` : you.email

  return (
    <div className="flex items-center gap-2.5">
      <Avatar initials={initialsOf(you.name)} tone="primary" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-semibold">{you.name}</span>
        <span className="text-caption text-ink-muted">{caption}</span>
      </div>
      <StatusBadge status={BADGE[application.identity.check]} />
    </div>
  )
}

interface SubmitButtonProps {
  application: Application
  answers: IdentityAnswers
  save: SectionSave
}

/** Saves, then submits the check. Disabled, saying why, until everything is in. */
function SubmitButton({ application, answers, save }: SubmitButtonProps) {
  const reasonId = useId()
  const storeSaved = useStoreSavedApplication()
  const submit = useMutation({
    mutationFn: async () => {
      await save.flush()

      return apiClient.send(endpoints.submitIdentity, undefined, { params: { id: application.id } })
    },
    onSuccess: storeSaved,
    meta: toastOnFailure('We couldn’t submit your identity check. Try again.'),
  })

  const missing = identityProblems(applicableIdentity(answers))
  const ready = missing.length === 0

  return (
    <>
      {!ready && (
        <span id={reasonId} className="text-table text-ink-muted">
          {submitReason(missing)}
        </span>
      )}
      <Button
        disabled={!ready}
        focusableWhenDisabled
        aria-describedby={ready ? undefined : reasonId}
        loading={submit.isPending}
        onClick={() => submit.mutate()}
      >
        Submit identity check
      </Button>
    </>
  )
}

/** Section 5: the signed-in user's own ID document and selfie. */
export function IdentitySection({ application: loaded }: { application: Application }) {
  const application = useLiveApplication(loaded)
  const { form, section } = useSectionForm(loaded, IDENTITY_RULES)
  const yourFirstName = firstName(useYou().name)
  const { answers } = section
  const { identity } = application
  const open = identityRefusal(identity) === undefined

  /** Another document needs its own photos, so the ones taken for the last are cleared. */
  function clearPhotos() {
    form.setFieldValue('front', undefined)
    form.setFieldValue('back', undefined)
  }

  return (
    <SectionFrame
      form={section}
      intro={`${yourFirstName}, this is your own check as the person applying. Upload one ID document and take a selfie. It takes about 3 minutes.`}
      aside={
        <WhyWeAsk title="Your privacy">
          <p>
            Your ID is checked by our verification partner and stored encrypted. {application.entityName}’s other users
            can’t see it.
          </p>
          <p>Stuck? You can finish on your phone from the link in your email.</p>
        </WhyWeAsk>
      }
      primary={open ? <SubmitButton application={application} answers={answers} save={section.save} /> : undefined}
    >
      <YouRow application={application} />
      {open ? (
        <>
          {identity.check === 'Failed' && (
            <p role="alert" className="danger-banner">
              Your check failed. {identity.checkProblem}. Check your photos, then submit again.
            </p>
          )}
          <form.AppField name="document" listeners={{ onChange: clearPhotos }}>
            {() => <DocumentChoice />}
          </form.AppField>
          <div className="grid grid-cols-2 gap-3">
            <form.AppField name="front">
              {() => <UploadCard label={answers.document === 'Passport' ? 'Photo page' : 'Front'} />}
            </form.AppField>
            {needsBack(answers.document) && (
              <form.AppField name="back">{() => <UploadCard label="Back" />}</form.AppField>
            )}
          </div>
          <form.AppField name="selfieAt">{() => <SelfieCard />}</form.AppField>
        </>
      ) : (
        <SubmittedCard identity={identity} firstName={yourFirstName} />
      )}
    </SectionFrame>
  )
}
