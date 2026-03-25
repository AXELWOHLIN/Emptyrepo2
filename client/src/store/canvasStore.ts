import { create } from 'zustand';
import type { CanvasObject } from '@ai-canvas/shared';

export type Tool = 'select' | 'pan' | 'sticky' | 'image' | 'ai';

interface GenerationHistoryItem {
  id: string;
  imageBase64: string;
  prompt: string;
  style?: string;
  timestamp: number;
}

interface CanvasState {
  // Viewport
  viewportX: number;
  viewportY: number;
  zoom: number;

  // Tools
  activeTool: Tool;
  setTool: (tool: Tool) => void;

  // Selection
  selectedIds: Set<string>;
  selectObject: (id: string, multi?: boolean) => void;
  clearSelection: () => void;

  // Viewport actions
  pan: (dx: number, dy: number) => void;
  setZoom: (zoom: number, cx: number, cy: number) => void;

  // AI Panel
  aiPanelOpen: boolean;
  toggleAIPanel: () => void;

  // Generation history
  generationHistory: GenerationHistoryItem[];
  addToHistory: (item: GenerationHistoryItem) => void;

  // Image-to-image source
  sourceImageId: string | null;
  setSourceImageId: (id: string | null) => void;

  // Generating state
  isGenerating: boolean;
  setIsGenerating: (v: boolean) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  viewportX: 0,
  viewportY: 0,
  zoom: 1,

  activeTool: 'select',
  setTool: (tool) => set({ activeTool: tool, ...(tool === 'ai' ? { aiPanelOpen: true } : {}) }),

  selectedIds: new Set(),
  selectObject: (id, multi) =>
    set((state) => {
      if (multi) {
        const next = new Set(state.selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return { selectedIds: next };
      }
      return { selectedIds: new Set([id]) };
    }),
  clearSelection: () => set({ selectedIds: new Set() }),

  pan: (dx, dy) =>
    set((state) => ({
      viewportX: state.viewportX + dx,
      viewportY: state.viewportY + dy,
    })),
  setZoom: (newZoom, cx, cy) =>
    set((state) => {
      const clampedZoom = Math.max(0.1, Math.min(5, newZoom));
      const scale = clampedZoom / state.zoom;
      return {
        zoom: clampedZoom,
        viewportX: cx - (cx - state.viewportX) * scale,
        viewportY: cy - (cy - state.viewportY) * scale,
      };
    }),

  aiPanelOpen: false,
  toggleAIPanel: () => set((state) => ({ aiPanelOpen: !state.aiPanelOpen })),

  generationHistory: [],
  addToHistory: (item) =>
    set((state) => ({
      generationHistory: [item, ...state.generationHistory].slice(0, 10),
    })),

  sourceImageId: null,
  setSourceImageId: (id) => set({ sourceImageId: id }),

  isGenerating: false,
  setIsGenerating: (v) => set({ isGenerating: v }),
}));
