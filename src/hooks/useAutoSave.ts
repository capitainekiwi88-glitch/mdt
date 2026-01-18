import { useEffect, useRef } from "react";

export interface UseAutoSaveOptions {
  delay?: number;
  onSave: () => void | Promise<void>;
  enabled?: boolean;
}

export const useAutoSave = (options: UseAutoSaveOptions) => {
  const { delay = 2000, onSave, enabled = true } = options;
  const timeoutRef = useRef<NodeJS.Timeout>();
  const isSavingRef = useRef(false);

  const triggerSave = () => {
    if (!enabled || isSavingRef.current) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(async () => {
      isSavingRef.current = true;
      try {
        await onSave();
      } catch (error) {
        console.error("Auto-save error:", error);
      } finally {
        isSavingRef.current = false;
      }
    }, delay);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { triggerSave };
};
