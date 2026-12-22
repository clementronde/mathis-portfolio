'use client';
import { create } from 'zustand';

export type AppId =
  | 'finder'
  | 'mail'
  | 'notes'
  | 'photos'
  | 'maps'
  | 'music'
  | 'photoshop'
  | 'premiere';

export type RecentItemType = 'project' | 'note';

// Finder "folder" ids that point at a curated section view rather than a single project.
export const FINDER_SECTION_IDS = ['recents', 'desktop', 'documents', 'social-media', 'photos', 'videos'] as const;
export type FinderSectionId = (typeof FINDER_SECTION_IDS)[number];

export interface RecentItem {
  id: string;
  type: RecentItemType;
  itemId: string;
}

const RECENT_ITEMS_LIMIT = 12;

function addRecentItem(items: RecentItem[], item: Omit<RecentItem, 'id'>) {
  const id = `${item.type}:${item.itemId}`;
  return [
    { id, ...item },
    ...items.filter((recent) => recent.id !== id),
  ].slice(0, RECENT_ITEMS_LIMIT);
}

interface WindowStore {
  openWindows: AppId[];
  activeWindow: AppId | null;
  finderFolder: string | null;
  finderNavigationVersion: number;
  photosAlbum: string | null;
  photosNavigationVersion: number;
  selectedNoteId: string | null;
  recentItems: RecentItem[];
  openWindow: (id: AppId, folder?: string | null) => void;
  openPhotosAlbum: (projectId: string | null) => void;
  openNote: (noteId: string) => void;
  setSelectedNote: (noteId: string) => void;
  recordRecentProject: (projectId: string) => void;
  recordRecentNote: (noteId: string) => void;
  closeWindow: (id: AppId) => void;
  focusWindow: (id: AppId) => void;
}

export const useWindowStore = create<WindowStore>((set) => ({
  openWindows: [],
  activeWindow: null,
  finderFolder: null,
  finderNavigationVersion: 0,
  photosAlbum: null,
  photosNavigationVersion: 0,
  selectedNoteId: null,
  recentItems: [],
  openWindow: (id, folder) =>
    set((state) => ({
      openWindows: state.openWindows.includes(id)
        ? state.openWindows
        : [...state.openWindows, id],
      activeWindow: id,
      finderFolder: folder !== undefined ? folder : state.finderFolder,
      finderNavigationVersion: id === 'finder' && folder !== undefined
        ? state.finderNavigationVersion + 1
        : state.finderNavigationVersion,
      // Photos relancée après fermeture : retour sur Focus plutôt que sur le dernier album
      ...(id === 'photos' && !state.openWindows.includes('photos')
        ? { photosAlbum: null, photosNavigationVersion: state.photosNavigationVersion + 1 }
        : {}),
      recentItems: id === 'finder' && folder && !FINDER_SECTION_IDS.includes(folder as FinderSectionId)
        ? addRecentItem(state.recentItems, { type: 'project', itemId: folder })
        : state.recentItems,
    })),
  openPhotosAlbum: (projectId) =>
    set((state) => ({
      openWindows: state.openWindows.includes('photos')
        ? state.openWindows
        : [...state.openWindows, 'photos'],
      activeWindow: 'photos',
      photosAlbum: projectId,
      photosNavigationVersion: state.photosNavigationVersion + 1,
    })),
  openNote: (noteId) =>
    set((state) => ({
      openWindows: state.openWindows.includes('notes')
        ? state.openWindows
        : [...state.openWindows, 'notes'],
      activeWindow: 'notes',
      selectedNoteId: noteId,
      recentItems: addRecentItem(state.recentItems, { type: 'note', itemId: noteId }),
    })),
  setSelectedNote: (noteId) =>
    set((state) => ({
      selectedNoteId: noteId,
      recentItems: addRecentItem(state.recentItems, { type: 'note', itemId: noteId }),
    })),
  recordRecentProject: (projectId) =>
    set((state) => ({
      recentItems: addRecentItem(state.recentItems, { type: 'project', itemId: projectId }),
    })),
  recordRecentNote: (noteId) =>
    set((state) => ({
      recentItems: addRecentItem(state.recentItems, { type: 'note', itemId: noteId }),
    })),
  closeWindow: (id) =>
    set((state) => ({
      openWindows: state.openWindows.filter((w) => w !== id),
      activeWindow: state.activeWindow === id ? null : state.activeWindow,
    })),
  focusWindow: (id) => set({ activeWindow: id }),
}));
