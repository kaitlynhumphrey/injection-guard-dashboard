import { createContext, useContext } from 'react';

/** A one-line result message shown in the app's notice bar, e.g. after a decision or an export. */
export interface Notice {
  tone: 'ok' | 'warn' | 'error';
  text: string;
}

/** Shows a notice (or clears it with null). Provided by DashboardLayout; a no-op outside it. */
export const NoticeContext = createContext<(n: Notice | null) => void>(() => {});
export const useNotice = () => useContext(NoticeContext);
