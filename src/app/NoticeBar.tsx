import { useEffect } from 'react';
import type { Notice } from '../shared/notice';

/** Success messages clear themselves after this long; warnings and errors stay until dismissed. */
const OK_DISMISS_MS = 8000;

export function NoticeBar({ notice, onDismiss }: { notice: Notice | null; onDismiss: () => void }) {
  useEffect(() => {
    if (notice?.tone !== 'ok') return;
    const t = setTimeout(onDismiss, OK_DISMISS_MS);
    return () => clearTimeout(t);
  }, [notice, onDismiss]);

  if (!notice) return null;
  return (
    <div role="status" className={`notice notice--toast notice--${notice.tone}`}>
      <span>{notice.text}</span>
      <button type="button" className="icon-btn" aria-label="Dismiss" onClick={onDismiss}>×</button>
    </div>
  );
}
