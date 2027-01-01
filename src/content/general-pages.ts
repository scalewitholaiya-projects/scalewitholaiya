// Which look, menu and footer a page has. Dental practices have their own pages. Every other public page is for any business, and has the normal Scale with Olaiya look.
/** The pages made for dental practices. A page's own children count too, except under the front page. */
export const DENTAL_PAGES = ['/', '/about', '/pricing', '/websites', '/win-back/dental', '/shop/dental'];
/** Articles written for dental practices. */
export const DENTAL_POSTS = ['how-fast-should-a-dental-practice-answer-an-enquiry', 'the-implant-patient-who-went-quiet', 'what-ai-should-and-should-not-say-to-your-patients'];
/** His admin and the private pages of clients. They keep the plain white look, and they have no menu or footer. */
const PRIVATE = ['/admin-olaiya', '/practice', '/papers', '/invoice', '/pay'];
const under = (path: string, page: string) => path === page || (page !== '/' && path.startsWith(`${page}/`));

export type Look = 'general' | 'dental';
export const lookOf = (path: string | null): Look => {
  const at = (path ?? '/').replace(/(.)\/+$/, '$1');
  return [...DENTAL_PAGES, ...PRIVATE, ...DENTAL_POSTS.map((slug) => `/blog/${slug}`)].some((page) => under(at, page)) ? 'dental' : 'general';
};
export const isGeneralPage = (path: string | null): boolean => lookOf(path) === 'general';
