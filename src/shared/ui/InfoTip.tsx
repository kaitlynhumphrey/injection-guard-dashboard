import { useId, type ReactNode } from 'react';
import { usePopover } from './usePopover';
import { Info } from './Icons';

interface Props {
  /** Accessible name of the button, e.g. "What the bar colours mean". */
  label: string;
  /** The explanation shown in the tooltip. */
  children: ReactNode;
}

/**
 * A small ⓘ button with an explanation. Hover or keyboard focus shows it; a click pins it open
 * (for touch), and Escape or an outside click closes it. Screen readers read it as the button's
 * description.
 */
export function InfoTip({ label, children }: Props) {
  const { open, rootRef, triggerProps } = usePopover();
  const tipId = useId();
  return (
    <span className="info" ref={rootRef}>
      <button type="button" className="info__btn" aria-label={label} aria-describedby={tipId} {...triggerProps} aria-controls={tipId}>
        <Info />
      </button>
      <span id={tipId} role="tooltip" className={open ? 'info__tip info__tip--open' : 'info__tip'}>
        {children}
      </span>
    </span>
  );
}
