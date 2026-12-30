/** A new, random name for a record. Browsers and the server both have this. On an old browser without it, the practice pages still work. */
export const randomUUID = (): string => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
