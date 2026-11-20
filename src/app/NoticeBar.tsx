import type { Notice } from '../events/DecisionButtons';

export function NoticeBar({ notice, onDismiss }: { notice: Notice | null; onDismiss: () => void }) {
  if (!notice) return null;
  return (
    <div role="status" className={`notice notice--${notice.tone}`}>
      <span>{notice.text}</span>
      <button type="button" className="icon-btn" aria-label="Dismiss" onClick={onDismiss}>×</button>
    </div>
  );
}
