/** Whether `text` holds what was typed, whatever the case. */
export const includesText = (text: string, typed: string) => text.toLowerCase().includes(typed.toLowerCase())
