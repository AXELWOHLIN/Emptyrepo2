export type CanvasObjectType = 'sticky' | 'image' | 'ai-image';

export interface CanvasObject {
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
}

export interface Room {
  id: string;
  name: string;
  createdAt: string;
  password?: string;
}

export interface GenerateRequest {
  mode: 'text-to-image' | 'image-to-image';
  prompt: string;
  style?: string;
  sourceImageBase64?: string;
  width: number;
  height: number;
}

export interface GenerateResponse {
  success: boolean;
  imageBase64?: string;
  error?: string;
}

export const STICKY_COLORS = [
  { name: 'Yellow', value: '#fef08a' },
  { name: 'Pink', value: '#fda4af' },
  { name: 'Blue', value: '#93c5fd' },
  { name: 'Green', value: '#86efac' },
  { name: 'Purple', value: '#c4b5fd' },
  { name: 'Orange', value: '#fed7aa' },
] as const;

export const STYLE_PRESETS = [
  { name: 'None', prefix: '' },
  { name: 'Photorealistic', prefix: 'photorealistic render of' },
  { name: 'Watercolor', prefix: 'watercolor painting of' },
  { name: 'Hand Sketch', prefix: 'hand-drawn pencil sketch of' },
  { name: 'Cinematic', prefix: 'cinematic film still of' },
  { name: 'Architectural', prefix: 'architectural diagram of' },
] as const;

export type UserPresence = {
  id: string;
  name: string;
  color: string;
  cursor: { x: number; y: number } | null;
};
