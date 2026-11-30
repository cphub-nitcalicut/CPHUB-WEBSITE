const IST_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

/**
 * Formats an ISO timestamp deterministically in IST so server and client HTML always match.
 */
export function formatContestDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return `${IST_DATE_TIME_FORMATTER.format(date)} IST`
}
