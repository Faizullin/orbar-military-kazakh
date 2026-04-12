import { create } from "zustand";

export type ToolbarType = "draw" | "measure" | "track";

interface MainToolbarState {
  /** Which sub-toolbar is currently expanded. null = all collapsed */
  currentToolbar: ToolbarType | null;
  /** Active layer ID for the draw toolbar to target */
  activeLayerId: string | null;

  toggleToolbar: (toolbar: ToolbarType) => void;
  clearToolbar: () => void;
  setActiveLayerId: (id: string | null) => void;
}

export const useMainToolbarStore = create<MainToolbarState>()((set, get) => ({
  currentToolbar: null,
  activeLayerId: null,

  toggleToolbar: (toolbar) =>
    set({ currentToolbar: get().currentToolbar === toolbar ? null : toolbar }),

  clearToolbar: () => set({ currentToolbar: null }),

  setActiveLayerId: (id) => set({ activeLayerId: id }),
}));
