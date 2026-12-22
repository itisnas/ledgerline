/** Something a section's answers still need, e.g. { field: 'website', message: 'Enter a full web address…' }. */
export type FieldProblem<Field extends string> = { field: Field; message: string }
