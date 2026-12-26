import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Eye } from 'lucide-react'
import type { Entity } from '@/contract'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, previewAction } from '@/web/api/entities'
import { buttonVariants } from '@/web/components/button-variants'

/** What every banking page starts with until its entity is live (canvas EntityMu); nothing for any other entity. */
export function PreviewBanner({ entity }: { entity?: Entity }) {
  if (!entity || !isInPreview(entity)) return null

  return (
    <section aria-label="Preview" className="brass-banner">
      <Eye aria-hidden="true" className="size-4.5 shrink-0 text-warning" />
      <span>
        <b className="font-semibold">Preview</b> · {entity.name} isn’t live yet. This is what you’ll be able to do once
        compliance approves your application.
      </span>
      <Link
        to="/onboarding/$appId"
        params={{ appId: entity.id }}
        className={buttonVariants({ variant: 'banner', size: 'sm', className: 'ms-auto' })}
      >
        {previewAction(entity)}
      </Link>
    </section>
  )
}

/** The same from the latest entities, so it goes as soon as the entity is live. */
export function LivePreviewBanner({ entityId }: { entityId: string }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())

  return <PreviewBanner entity={entities.find((candidate) => candidate.id === entityId)} />
}
