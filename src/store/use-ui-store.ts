import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TAB_ORBAT } from "@/types/constants";

export const prevToeIncludeSubordinates: boolean | undefined = undefined;

// ==========================================
// 1. UI STORE
// ==========================================

interface UiState {
  // --- Non-persisted State ---
  modalOpen: boolean;
  editToolbarActive: boolean;
  measurementActive: boolean;
  getLocationActive: boolean;
  activeItem: any | null; // Tip: Replace 'any' with your actual item type
  activeStateItem: any | null;
  mobilePanelOpen: boolean;
  layersPanelActive: boolean;
  activeTabIndex: number | string; // Adjust type based on TAB_ORBAT
  showSearch: boolean;
  searchGeoMode: boolean;
  mapLayersPanelOpen: boolean;
  showToolbar: boolean;
  showLeftPanel: boolean;
  toeTabIndex: number;
  prevToeIncludeSubordinates?: boolean;
  prevSuppliesIncludeSubordinates?: boolean;
  popperCounter: number;
  recordHierarchyChanges: boolean;

  // --- Persisted State ---
  debugMode: boolean;
  showFps: boolean;
  mobilePanelHeight: number;
  showTimeline: boolean;
  showOrbatBreadcrumbs: boolean;
  goToNextOnSubmit: boolean;
  toeIncludeSubordinates: boolean;

  // --- Actions (Setters) ---
  // In React, state is immutable, so you need setter functions
  set: (partial: Partial<UiState> | ((state: UiState) => Partial<UiState>)) => void;
  setEditToolbarActive: (active: boolean) => void;

  // --- Getters ---
  shortcutsEnabled: () => boolean;
  escEnabled: () => boolean;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      // Initial Non-persisted State
      modalOpen: false,
      editToolbarActive: false,
      measurementActive: false,
      getLocationActive: false,
      activeItem: null,
      activeStateItem: null,
      mobilePanelOpen: false,
      layersPanelActive: false,
      activeTabIndex: TAB_ORBAT,
      showSearch: false,
      searchGeoMode: false,
      mapLayersPanelOpen: true,
      showToolbar: true,
      showLeftPanel: true,
      toeTabIndex: 0,
      prevToeIncludeSubordinates: undefined,
      prevSuppliesIncludeSubordinates: undefined,
      popperCounter: 0,
      recordHierarchyChanges: false,

      // Initial Persisted State (Defaults)
      debugMode: false,
      showFps: false,
      mobilePanelHeight: 360,
      showTimeline: true,
      showOrbatBreadcrumbs: true,
      goToNextOnSubmit: true,
      toeIncludeSubordinates: true,

      // Actions
      // A generic setter mimics Pinia's ability to directly mutate any state
      set: (partial) => set(partial),
      setEditToolbarActive: (active) => set({ editToolbarActive: active }),

      // Getters (Functions that access current state via get())
      shortcutsEnabled: () => !get().modalOpen,
      escEnabled: () => {
        const state = get();
        return !(
          state.modalOpen ||
          state.editToolbarActive ||
          state.measurementActive ||
          state.getLocationActive ||
          state.popperCounter > 0
        );
      },
    }),
    {
      name: "ui-storage", // The key used in localStorage
      // partialize strictly defines which properties should be saved to localStorage
      partialize: (state) => ({
        debugMode: state.debugMode,
        showFps: state.showFps,
        mobilePanelHeight: state.mobilePanelHeight,
        showTimeline: state.showTimeline,
        showOrbatBreadcrumbs: state.showOrbatBreadcrumbs,
        goToNextOnSubmit: state.goToNextOnSubmit,
        toeIncludeSubordinates: state.toeIncludeSubordinates,
      }),
    }
  )
);

// ==========================================
// 2. WIDTH STORE
// ==========================================

interface WidthState {
  orbatPanelWidth: number;
  detailsWidth: number;
  setOrbatPanelWidth: (width: number) => void;
  setDetailsWidth: (width: number) => void;
  resetOrbatPanelWidth: () => void;
  resetDetailsWidth: () => void;
}

export const useWidthStore = create<WidthState>()(
  persist(
    (set) => ({
      // State
      orbatPanelWidth: 400,
      detailsWidth: 400,

      // Actions
      setOrbatPanelWidth: (width) => set({ orbatPanelWidth: width }),
      setDetailsWidth: (width) => set({ detailsWidth: width }),
      resetOrbatPanelWidth: () => set({ orbatPanelWidth: 400 }),
      resetDetailsWidth: () => set({ detailsWidth: 400 }),
    }),
    {
      name: "panel-width-storage", // The key used in localStorage
      // No partialize needed here because all properties in this store are persisted
    }
  )
);