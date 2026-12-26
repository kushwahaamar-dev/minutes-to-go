const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Text or an attribute value, safe to put into HTML whatever a list says. */
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

/** A link, only if it is a web or mail address: a list can carry any string. */
export function link(href: string, text: string): string {
  return /^(?:https?:\/\/|mailto:)/.test(href)
    ? `<a href="${esc(href)}" rel="noreferrer">${esc(text)}</a>`
    : esc(text);
}
