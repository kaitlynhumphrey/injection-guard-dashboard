/** Path to a tab, optionally with an event open, e.g. /events/<id> or /review. */
export const eventPath = (tab: 'events' | 'review', id?: string | null) =>
  `/${tab}${id ? `/${encodeURIComponent(id)}` : ''}`;
