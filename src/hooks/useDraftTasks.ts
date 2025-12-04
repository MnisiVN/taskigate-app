import { useState, useEffect } from "react";

const DRAFT_TASKS_KEY = "draft_tasks";

export interface DraftTask {
  id: string;
  title: string;
  description?: string;
  category_slug?: string;
  budget?: number;
  created_at: string;
  updated_at: string;
}

export const useDraftTasks = () => {
  const [drafts, setDrafts] = useState<DraftTask[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(DRAFT_TASKS_KEY);
    if (stored) {
      try {
        setDrafts(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse draft tasks:", e);
      }
    }
  }, []);

  const saveDraft = (draft: Omit<DraftTask, "id" | "created_at" | "updated_at">) => {
    const newDraft: DraftTask = {
      ...draft,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    setDrafts(prev => {
      const updated = [newDraft, ...prev].slice(0, 10); // Keep max 10 drafts
      localStorage.setItem(DRAFT_TASKS_KEY, JSON.stringify(updated));
      return updated;
    });
    
    return newDraft.id;
  };

  const updateDraft = (id: string, updates: Partial<DraftTask>) => {
    setDrafts(prev => {
      const updated = prev.map(d => 
        d.id === id 
          ? { ...d, ...updates, updated_at: new Date().toISOString() }
          : d
      );
      localStorage.setItem(DRAFT_TASKS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const deleteDraft = (id: string) => {
    setDrafts(prev => {
      const updated = prev.filter(d => d.id !== id);
      localStorage.setItem(DRAFT_TASKS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const getDraft = (id: string) => drafts.find(d => d.id === id);

  return {
    drafts,
    saveDraft,
    updateDraft,
    deleteDraft,
    getDraft,
    hasDrafts: drafts.length > 0,
  };
};
