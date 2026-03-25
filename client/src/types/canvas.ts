export type CanvasObjectType = 'sticky' | 'image' | 'ai-image';

export type CanvasObject = {
  id: string;
  type: CanvasObjectType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  locked: boolean;
  zIndex: number;
  // sticky-specific
  text?: string;
  color?: string;
  // image-specific
  src?: string;
  // ai-image-specific
  prompt?: string;
  style?: string;
  loading?: boolean;
};

export type Tool = 'select' | 'pan' | 'sticky' | 'image' | 'ai';

export type CursorInfo = {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
};

export type Room = {
  id: string;
  name: string;
  createdAt: string;
};

export type GenerateRequest = {
  mode: 'text-to-image' | 'image-to-image';
  prompt: string;
  style?: string;
  sourceImageBase64?: string;
  width: number;
  height: number;
};

export type StylePreset = {
  id: string;
  label: string;
  prefix: string;
};

export const STYLE_PRESETS: StylePreset[] = [
  { id: 'none', label: 'None', prefix: '' },
  { id: 'photorealistic', label: 'Photorealistic', prefix: 'photorealistic render, ' },
  { id: 'watercolor', label: 'Watercolor', prefix: 'watercolor painting, ' },
  { id: 'sketch', label: 'Hand Sketch', prefix: 'hand drawn sketch, pencil drawing, ' },
  { id: 'cinematic', label: 'Cinematic', prefix: 'cinematic shot, dramatic lighting, ' },
  { id: 'architectural', label: 'Architectural', prefix: 'architectural diagram, technical drawing, ' },
];

export const STICKY_COLORS = [
  '#FEF3C7', // amber-100
  '#DBEAFE', // blue-100
  '#D1FAE5', // green-100
  '#FCE7F3', // pink-100
  '#EDE9FE', // violet-100
  '#FEE2E2', // red-100
  '#E0F2FE', // sky-100
  '#FEF9C3', // yellow-100
];

export const CURSOR_COLORS = [
  '#EF4444', '#3B82F6', '#10B981', '#F59E0B',
  '#8B5CF6', '#EC4899', '#06B6D4', '#F97316',
];
