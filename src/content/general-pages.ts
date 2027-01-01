/** The pages that only people with another business reach. Their menu and footer have no dental words. */
export const GENERAL_PAGES = ['/win-back', '/lost-customer-audit'];
export const isGeneralPage = (path: string | null): boolean => GENERAL_PAGES.includes(path ?? '');
