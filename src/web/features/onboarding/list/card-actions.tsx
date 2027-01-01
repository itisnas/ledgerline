import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { ApplicationSummary } from '@/contract'
import { buttonVariants } from '@/web/components/button-variants'
import { SECTIONS } from '../section-list'
import type { CardProps } from './card-columns'

function firstUnfinishedStep(application: ApplicationSummary) {
  const section = application.sections.find((s) => s.status !== 'Complete') ?? application.sections[0]

  return SECTIONS[section.name].step
}

/** Overview is always there; the main action depends on whose move it is. */
export function CardActions({ application }: CardProps) {
  const overview = { to: '/onboarding/$appId', params: { appId: application.id } } as const
  const small = (variant: 'ghost' | 'primary' | 'secondary') => buttonVariants({ variant, size: 'sm' })

  return (
    <>
      <Link {...overview} className={small('ghost')}>
        Open overview
      </Link>
      {application.status === 'More information needed' && (
        <Link {...overview} className={small('primary')}>
          Respond
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
      {application.status === 'Draft' && (
        <Link
          to="/onboarding/$appId/$step"
          params={{ appId: application.id, step: firstUnfinishedStep(application) }}
          className={small('secondary')}
        >
          Continue
        </Link>
      )}
      {(application.status === 'In review' || application.status === 'Submitted') && (
        <Link {...overview} className={small('secondary')}>
          View status
        </Link>
      )}
    </>
  )
}
