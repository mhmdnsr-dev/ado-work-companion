/** "10:42" today, else "26 Dec, 10:42". */
export function formatWhen(iso?: string): string {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  return new Intl.DateTimeFormat(
    undefined,
    date.toDateString() === now.toDateString()
      ? { timeStyle: 'short' }
      : {
          day: 'numeric',
          month: 'short',
          year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        },
  ).format(date);
}
