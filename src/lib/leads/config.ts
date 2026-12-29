// Whether the lead system is connected. Everything here stays off until its keys are in Vercel.
// Production only: a preview of the site never touches real people, and shows made-up leads instead.

/** Read at the moment of use, so tests can set them. */
export const env = {
  serviceAccount: () => process.env.FIREBASE_SERVICE_ACCOUNT?.trim() ?? '',
  cronSecret: () => process.env.CRON_SECRET?.trim() ?? '',
  resend: () => process.env.RESEND_API_KEY?.trim() ?? '',
  /** Holding back a reminder needs Resend's full-access key. The newsletter already uses one. */
  resendFull: () => process.env.RESEND_CONTACTS_KEY?.trim() || (process.env.RESEND_API_KEY?.trim() ?? ''),
  paystack: () => process.env.PAYSTACK_SECRET_KEY?.trim() ?? '',
  calendly: () => process.env.CALENDLY_TOKEN?.trim() ?? '',
};

export const isPreview = () => process.env.VERCEL_ENV === 'preview';
export const leadsOn = () => Boolean(env.serviceAccount() && env.cronSecret()) && !isPreview();
/** Previews show the forms and pages with nothing saved and nothing sent. */
export const practice = () => isPreview() || process.env.LEADS_PRACTICE === '1';

export const SITE = 'https://www.scalewitholaiya.com';
