import { Button } from '@/web/components/button'
import { CodeInputSkeleton } from '@/web/components/code-input-skeleton'

/** A code form while its page loads, laid out as the real one. Apart from it, so a first visit doesn't load the form code. */
export function CodeFormSkeleton({ label, submit }: { label: string; submit: string }) {
  return (
    <div className="flex flex-col gap-4">
      <CodeInputSkeleton label={label} />
      <p className="form-error" />
      <Button size="lg" disabled>
        {submit}
      </Button>
    </div>
  )
}
