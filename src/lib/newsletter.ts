// Copies newsletter sign-ups to Resend, which sends the newsletter. The website's own list in Firebase
// is saved first, so a problem here never loses anyone. Off until RESEND_CONTACTS_KEY is set in Vercel.

const API = 'https://api.resend.com/contacts';

export const newsletterOn = () => Boolean(process.env.RESEND_CONTACTS_KEY);

export const validEmail = (email: string) => email.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(email);

/** Names end up in greetings, so anything that looks like a link or code is left out. */
const cleanName = (name: unknown) => {
  const text = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  return text.length <= 60 && /^[\p{L}\p{M} .’'-]*$/u.test(text) ? text : '';
};

export async function addToNewsletter(person: { email: string; firstName?: unknown; lastName?: unknown }): Promise<void> {
  const key = process.env.RESEND_CONTACTS_KEY?.trim();
  const email = person.email.trim().toLowerCase();
  if (!key || !validEmail(email)) return;
  const send = (url: string, init?: RequestInit) => fetch(url, {
    ...init, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(6000),
  });

  try {
    // Someone already on the list is left alone, so a person who unsubscribed is never switched back on by somebody else.
    const found = await send(`${API}/${encodeURIComponent(email)}`);
    if (found.ok) return;
    if (found.status !== 404) return console.error(`Newsletter: could not check the list (${found.status})`);

    // Names are left out when we don't have them, as with the email-only form in the footer.
    const firstName = cleanName(person.firstName);
    const lastName = cleanName(person.lastName);
    const segment = process.env.RESEND_SEGMENT_ID?.trim();
    const added = await send(API, {
      method: 'POST',
      body: JSON.stringify({ email, ...(firstName && { first_name: firstName }), ...(lastName && { last_name: lastName }), unsubscribed: false, ...(segment && { segments: [{ id: segment }] }) }),
    });
    // The status only, so no personal details end up in the logs.
    if (!added.ok) console.error(`Newsletter: could not add someone (${added.status})`);
  } catch {
    console.error('Newsletter: could not reach the email service');
  }
}
