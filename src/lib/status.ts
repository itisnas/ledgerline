// Every status uses exactly one colour, everywhere it appears (spec, "Status colours").
export const STATUS_TONES = {
  success: ['Active', 'Approved', 'Sent', 'Completed', 'Settled', 'Paid', 'Verified', 'Complete', 'Match', 'Healthy', 'Low risk'],
  info: ['Submitted', 'In review', 'Pending', 'Processing', 'Link sent', 'In progress', 'Invited', 'Preview'],
  warning: [
    'Awaiting approval',
    'Scheduled',
    'More information needed',
    'Action required',
    'Needs information',
    'Close match',
    'Unpaid',
    'Waiting on client',
    'Degraded',
    'Medium risk',
  ],
  danger: ['Failed', 'Rejected', 'Overdue', 'No match', 'Suspended', 'Down', 'Partial outage', 'High risk', 'True match'],
  neutral: [
    'Draft',
    'Not started',
    'Not sent',
    'Not reviewed',
    'Unassigned',
    'Inactive',
    'Cancelled',
    'Expired',
    'False positive',
    'Sample',
  ],
} as const

export type Tone = keyof typeof STATUS_TONES
export type Status = (typeof STATUS_TONES)[Tone][number]
