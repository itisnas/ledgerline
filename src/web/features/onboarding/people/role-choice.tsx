import type { PersonRole } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { fieldId } from '../sections/field-id'

const ROLE_LABEL: Record<PersonRole, string> = {
  Director: 'Director',
  Proprietor: 'Proprietor',
  Partner: 'Partner',
  Owner: 'Owner (25% or more)',
  Signatory: 'Signatory',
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
            {ROLE_LABEL[role]}
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
