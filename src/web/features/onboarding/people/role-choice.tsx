import { OWNER_MIN_PERCENT, type PersonRole } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { fieldId } from '../sections/field-id'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

/** An owner's share is part of the question, so it's said here. */
const ROLE_CHOICE: Record<PersonRole, string> = {
  ...PERSON_ROLE_LABEL,
  owner: `${PERSON_ROLE_LABEL.owner} (${OWNER_MIN_PERCENT}% or more)`,
}

export interface RoleChoiceProps {
  entityName: string
  roles: PersonRole[]
}

/** The person's roles, from those the business has. */
export function RoleChoice({ entityName, roles }: RoleChoiceProps) {
  const { value, onChange, error } = useBoundField<PersonRole[]>()
  const id = fieldId('roles')
  // In the offered order, so unticking and ticking again leaves the roles as they were.
  const toggle = (role: PersonRole, on: boolean) => onChange(roles.filter((r) => (r === role ? on : value.includes(r))))

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={describedBy(id, undefined, error)}
      className="flex flex-col gap-1.5 outline-none"
    >
      <legend className="mb-1.5 text-table font-medium">Their role at {entityName}</legend>
      <div className="flex flex-wrap gap-4">
        {roles.map((role) => (
          <label key={role} className="flex items-center gap-2 text-table">
            <Checkbox checked={value.includes(role)} onCheckedChange={(on) => toggle(role, on)} />
            {ROLE_CHOICE[role]}
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
