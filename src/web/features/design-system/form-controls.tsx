import { Checkboxes, RadioGroups } from './choice-controls'
import { Section } from './shared'
import { Switchers } from './switchers'
import { OtherInputs, Selects, TextFields } from './text-controls'

export function FormControlSection() {
  return (
    <Section
      n="06"
      title="Form controls"
      note="Inputs 32px, 8px radius, 13px text. Inline validation under the field, in words that say what to do."
    >
      <TextFields />
      <OtherInputs />
      <Selects />
      <Checkboxes />
      <RadioGroups />
      <Switchers />
    </Section>
  )
}
