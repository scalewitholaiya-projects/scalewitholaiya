/** Called after a sign-up is saved. The visitor never waits for it, and never sees a problem from it. */
export function joinNewsletter(person: { email: string; firstName?: string; lastName?: string }) {
  fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(person), keepalive: true }).catch(() => {});
}
