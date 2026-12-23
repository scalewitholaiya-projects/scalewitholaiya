'use server';

import { z } from 'zod';

const subscriberSchema = z.object({
  email: z.string().trim().email().max(254),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
});

/**
 * Copies a newsletter sign-up to MailerLite. Sign-ups are saved in Firebase first,
 * so a problem here never loses one. Does nothing until MAILERLITE_API_KEY is set.
 */
export async function addToMailerLite(subscriber: z.infer<typeof subscriberSchema>): Promise<void> {
  const apiKey = process.env.MAILERLITE_API_KEY;
  const parsed = subscriberSchema.safeParse(subscriber);
  if (!apiKey || !parsed.success) return;

  const { email, firstName, lastName } = parsed.data;
  const groupId = process.env.MAILERLITE_GROUP_ID;

  try {
    const response = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email,
        fields: {
          ...(firstName && { name: firstName }),
          ...(lastName && { last_name: lastName }),
        },
        ...(groupId && { groups: [groupId] }),
      }),
      signal: AbortSignal.timeout(8000),
    });
    // Log the status only, so no personal details end up in the logs.
    if (!response.ok) console.error(`MailerLite sign-up failed with status ${response.status}`);
  } catch {
    console.error('MailerLite sign-up failed: could not reach the service');
  }
}
