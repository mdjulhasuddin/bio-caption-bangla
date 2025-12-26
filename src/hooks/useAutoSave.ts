import { useState, useEffect, useCallback, useRef } from "react";

interface UseAutoSaveOptions {
  data: Record<string, any>;
  key: string;
  delay?: number;
}

export const useAutoSave = ({ data, key, delay = 3000 }: UseAutoSaveOptions) => {
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const save = useCallback(() => {
    setIsSaving(true);
    try {
      localStorage.setItem(`draft_${key}`, JSON.stringify(data));
      setLastSaved(new Date());
    } catch (error) {
      console.error("Auto-save failed:", error);
    } finally {
      setIsSaving(false);
    }
  }, [data, key]);

  const loadDraft = useCallback(() => {
    try {
      const saved = localStorage.getItem(`draft_${key}`);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error("Failed to load draft:", error);
    }
    return null;
  }, [key]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(`draft_${key}`);
      setLastSaved(null);
    } catch (error) {
      console.error("Failed to clear draft:", error);
    }
  }, [key]);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      if (Object.values(data).some(v => v !== "" && v !== null && v !== undefined)) {
        save();
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, delay, save]);

  return {
    lastSaved,
    isSaving,
    save,
    loadDraft,
    clearDraft,
  };
};
