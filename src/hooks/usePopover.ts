import { useId, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';

/**
 * Open/close wiring for a button that opens a panel: closes on an outside click or Escape,
 * and returns focus to the button. `onOpen` runs just before opening (e.g. to reset a form).
 */
export function usePopover(onOpen?: () => void) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  // An outside click leaves focus where the user clicked; Escape returns it to the button.
  useDismiss(rootRef, open, (how) => close(how === 'escape'));

  const toggle = () => {
    if (open) return close();
    onOpen?.();
    setOpen(true);
  };

  return {
    open,
    close,
    rootRef,
    panelId,
    /** Spread onto the trigger button. */
    triggerProps: {
      ref: triggerRef,
      'aria-expanded': open,
      'aria-controls': open ? panelId : undefined,
      onClick: toggle,
    },
  };
}
