import { useId, type ComponentProps } from 'react'

type TextFieldProps = ComponentProps<'input'> & { label: string }

export function TextField({ label, ...input }: TextFieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-table font-medium">
        {label}
      </label>
      <input id={id} className="input" {...input} />
    </div>
  )
}
