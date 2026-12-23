import type { ReactNode } from 'react'
import type { SectionName } from '@/contract'
import { WhyWeAsk } from './why-we-ask'

/** The line under a section's title, and its end column. */
export type SectionCopy = { intro: string; aside: ReactNode }

/**
 * What each section says around its form. It needs no answers, so a section's loading view shows it too.
 * Verify your identity has none here: its copy names the applicant and the entity, so it brings its own.
 */
export const SECTION_COPY: Record<SectionName, SectionCopy | undefined> = {
  'Entity type': {
    intro: 'Tell us what kind of business you are, so we ask only what applies to you.',
    aside: (
      <WhyWeAsk>
        <p>The type decides who counts as a person with significant control and which documents we need.</p>
        <p>Not sure? Your certificate of incorporation says which type you are.</p>
      </WhyWeAsk>
    ),
  },
  'Company details': {
    intro: 'Search Companies House and we’ll fill in what it holds. Check the rest and add how you trade.',
    aside: (
      <WhyWeAsk>
        <p>
          We match your details against the official register. Anything that came from Companies House can’t be edited
          here.
        </p>
        <p>Your trading address is where the business actually operates, if that’s different.</p>
      </WhyWeAsk>
    ),
  },
  'Business profile': {
    intro: 'Tell us what you do and how you expect to use your account. Estimates are fine.',
    aside: (
      <WhyWeAsk>
        <p>Regulators require us to understand how you’ll use your account, so we can spot anything unusual.</p>
        <p>You can change these later. Volumes well above your estimate may prompt a check-in.</p>
      </WhyWeAsk>
    ),
  },
  People: {
    intro:
      'Add every director, everyone who owns 25% or more, and anyone who’ll sign for the business. Each person verifies their own identity.',
    aside: (
      <WhyWeAsk title="Who counts">
        <p>
          A person with significant control owns or controls 25% or more of the business, directly or through other
          companies.
        </p>
        <p>Each person gets their own link to verify their ID. You can’t do it for them.</p>
      </WhyWeAsk>
    ),
  },
  'Verify your identity': undefined,
  Documents: {
    intro: 'Upload the documents below. We check each one is valid, readable and recent.',
    aside: (
      <WhyWeAsk title="What we accept">
        <p>
          Proof of address can be a utility bill, council tax bill or bank statement for the business, dated in the last
          3 months.
        </p>
        <p>Documents in another language need a certified English translation.</p>
      </WhyWeAsk>
    ),
  },
  'Declarations and review': {
    intro: 'Check your answers, confirm the declarations, then submit.',
    aside: (
      <WhyWeAsk title="After you submit">
        <p>
          We review your application, usually within 2 working days. You can explore a preview of banking while you
          wait.
        </p>
        <p>If we need anything else, we’ll email you and list it on your application.</p>
      </WhyWeAsk>
    ),
  },
}
