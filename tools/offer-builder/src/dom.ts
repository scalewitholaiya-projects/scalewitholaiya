// Builds elements from text only. There is no HTML string path, so answers
// or imported text can never become markup.
type Child = Node | string | null | false | undefined | Child[];
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) if (child || child === '') el.append(child as Node | string);
  return el;
}

/** The same for SVG shapes. */
export function s(tag: string, props: Props = {}, ...children: Child[]): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, String(value));
  for (const child of children.flat(Infinity)) if (child) el.append(child as Node);
  return el;
}

/** Offers a file made in this tab. Nothing is uploaded. */
export function saveFile(bytes: BlobPart, type: string, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = h('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function announce(message: string): void {
  const live = document.getElementById('live')!;
  live.textContent = '';
  setTimeout(() => { live.textContent = message; }, 50);
}

/** Copies text. If the browser refuses, shows it selected for manual copying. */
export async function copyText(text: string, status: HTMLElement, label: string, doneMessage: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    status.replaceChildren(h('p', {}, doneMessage));
    announce(doneMessage);
  } catch {
    const area = h('textarea', { rows: '8', readonly: true, id: `${status.id}-text` });
    area.value = text;
    const message = 'Copying was blocked. The text is selected below. Press Ctrl+C, or Command+C on a Mac.';
    status.replaceChildren(h('p', {}, message), h('label', { for: area.id }, label), area);
    area.focus();
    area.select();
    announce(message);
  }
}
