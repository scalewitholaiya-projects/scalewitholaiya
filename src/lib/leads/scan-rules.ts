// What a signed copy may be when it comes back. The page and the website both go by these.
const MB = 1024 * 1024;
export const SCAN = { files: 40, most: 12 * MB, piece: 480 * 1024, tries: 8 };
export const scanPieces = (size: number) => Math.ceil(size / SCAN.piece);
