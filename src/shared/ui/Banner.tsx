import type { ReactNode } from 'react';
import { Warning } from './Icons';

interface Props {
  /** `warn` (default) is a status message; `error` is announced as an alert. */
  tone?: 'warn' | 'error';
  /** Show the warning triangle before the text. */
  icon?: boolean;
  children: ReactNode;
}

/** A page-level message above the content: row limit, judge failures, load errors. */
export function Banner({ tone = 'warn', icon = false, children }: Props) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={tone === 'error' ? 'banner banner--error' : 'banner'}>
      {icon && (
        <span className="banner__icon">
          <Warning />
        </span>
      )}
      <div className="banner__text">{children}</div>
    </div>
  );
}
