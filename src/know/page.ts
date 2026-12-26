/** What a page says in plain HTML before any script runs, and how it is described to search and to link previews. */
export interface PageContent {
  title: string;
  description: string;
  /** HTML for inside `<main>`. */
  body: string;
}
