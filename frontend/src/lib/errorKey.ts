/** Translation key for a failed request, so the raw message is never shown */
export function errorKey(err: unknown): string {
  const status = (err as { response?: { status?: number } } | null)?.response?.status;
  return status === 429 ? 'errors.tooManyRequests' : 'errors.generic';
}
