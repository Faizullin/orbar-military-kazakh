import { useState, useCallback } from "react";

/**
 * A typesafe hook for controlling dialogs/modals with optional data.
 * @template T The type of data passed to the dialog when opening.
 */
export type DialogControl<T = void> = {
  isOpen: boolean;
  data: T | null;
  open: (data: T) => void;
  close: () => void;
  toggle: (data: T) => void;
};

export function useDialogControl<T = void>(): DialogControl<T> {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<T | null>(null);

  const open = useCallback((data: T) => {
    setData(data);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    // Delay clearing data to avoid UI flickers during close animation
    setTimeout(() => setData(null), 200);
  }, []);

  const toggle = useCallback((data: T) => {
    setIsOpen((prev) => {
      if (!prev) setData(data);
      return !prev;
    });
  }, []);

  return {
    isOpen,
    data,
    open,
    close,
    toggle,
  };
}
