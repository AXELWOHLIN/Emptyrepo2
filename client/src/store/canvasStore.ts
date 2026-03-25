import { create } from 'zustand';
import type { Tool, CanvasObject } from '../types/canvas';

type CanvasState = {
  // Viewport
  panX: number;
  panY: number;
  zoom: number;

  // Tool
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;

  // AI Panel
  aiPanelOpen: boolean;
  toggleAIPanel: () => void;
  setAIPanelOpen: (open: boolean) => void;

  // Selection
  selectedObjectId: string | null;
  setSelectedObjectId: (id: string | null) => void;

  // Viewport controls
  setPan: (x: number, y: number) => void;
  setZoom: (zoom: number) => void;

  // Generation history
  generationHistory: Array<{ id: string; prompt: string; image: string; timestamp: number }>;
  addToHistory: (entry: { prompt: string; image: string }) => void;

  // Room
  roomId: string;
  userName: string;
  setRoomId: (id: string) => void;
  setUserName: (name: string) => void;
};

export const useCanvasStore = create<CanvasState>((set) => ({
  panX: 0,
  panY: 0,
  zoom: 1,

  activeTool: 'select',
  setActiveTool: (tool) => set({ activeTool: tool }),

  aiPanelOpen: false,
  toggleAIPanel: () => set((s) => ({ aiPanelOpen: !s.aiPanelOpen })),
  setAIPanelOpen: (open) => set({ aiPanelOpen: open }),

  selectedObjectId: null,
  setSelectedObjectId: (id) => set({ selectedObjectId: id }),

  setPan: (panX, panY) => set({ panX, panY }),
  setZoom: (zoom) => set({ zoom }),

  generationHistory: [],
  addToHistory: (entry) =>
    set((s) => ({
      generationHistory: [
        { ...entry, id: Math.random().toString(36).slice(2), timestamp: Date.now() },
        ...s.generationHistory,
      ].slice(0, 10),
    })),

  roomId: '',
  userName: '',
  setRoomId: (roomId) => set({ roomId }),
  setUserName: (userName) => set({ userName }),
}));
