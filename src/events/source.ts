import type { ScanEvent } from './types';

/**
 * Argument scans (tools such as exec or message) have no source URL: the plugin scanned the
 * tool's arguments instead of a file or page (DASHBOARD.md §4, source_url).
 */
export const isArgumentScan = (e: Pick<ScanEvent, 'sourceUrl'>) => !e.sourceUrl;

/** What to call an argument scan's source, e.g. "exec arguments". */
export const argumentsLabel = (tool: string) => `${tool} arguments`;

/** Short source label: URL host + path, file name, or "<tool> arguments". */
export function sourceLabel(sourceUrl: string | null, tool: string): string {
  if (!sourceUrl) return argumentsLabel(tool);
  if (/^https?:\/\//i.test(sourceUrl)) {
    try {
      const u = new URL(sourceUrl);
      return u.host + (u.pathname === '/' ? '' : u.pathname);
    } catch {
      return sourceUrl;
    }
  }
  return sourceUrl.split('/').pop() || sourceUrl;
}
