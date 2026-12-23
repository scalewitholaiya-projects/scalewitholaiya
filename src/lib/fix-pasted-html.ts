/**
 * Posts pasted into the editor as code are saved with the tags as visible text,
 * such as "<p>&lt;h3&gt;Title&lt;/h3&gt;</p>". This turns them back into real headings and paragraphs.
 * Posts written normally in the editor are returned unchanged.
 */
export function fixPastedHtml(html: string): string {
  if (!/&lt;(p|h[1-6]|ul|ol)&gt;/i.test(html)) return html;
  return html
    .replace(/<\/?p>/gi, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    // Blank space between blocks would show as large gaps.
    .replace(/(?:\s|&nbsp;|<br\s*\/?>)+(?=<\/?(?:p|h[1-6]|ul|ol|li)\b)/gi, '');
}
