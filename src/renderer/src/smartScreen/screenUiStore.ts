// Which screen the Screens drawer shows, and requests to open it (a click
// on a screen marker in a station view).
import {create} from 'zustand';

type ScreenUiState = {
  displayId: string | null;
  // Counts open requests: the workspace opens the drawer when it changes.
  openRequests: number;
  select: (displayId: string | null) => void;
  openFor: (displayId: string) => void;
};

export const useScreenUiStore = create<ScreenUiState>()((set) => ({
  displayId: null,
  openRequests: 0,
  select: (displayId) => set({displayId}),
  openFor: (displayId) =>
    set((state) => ({displayId, openRequests: state.openRequests + 1})),
}));
