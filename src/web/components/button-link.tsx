import { createLink } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { useRefusal } from './access'
import { Button } from './button'
import { buttonVariants, type Look } from './button-variants'
import { cn } from '@/web/lib/utils'

type ButtonAnchorProps = ComponentProps<'a'> & Look

/** Under a Can that says no there's nowhere to go, so it's the same button, disabled. */
function ButtonAnchor({ variant, size, className, children, ...props }: ButtonAnchorProps) {
  const refused = useRefusal()

  if (refused) {
    return (
      <Button variant={variant} size={size} className={className}>
        {children}
      </Button>
    )
  }

  return (
    <a className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {children}
    </a>
  )
}

/** A router link that looks like a button. */
export const ButtonLink = createLink(ButtonAnchor)
