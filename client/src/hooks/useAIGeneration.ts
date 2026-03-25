import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import type { CanvasObject, GenerateRequest } from '@ai-canvas/shared';
import { useCanvasStore } from '../store/canvasStore';

export function useAIGeneration(
  addObject: (obj: CanvasObject) => void,
  objects: Map<string, CanvasObject>,
  getMaxZIndex: () => number
) {
  const {
    viewportX, viewportY, zoom,
    setIsGenerating, addToHistory, sourceImageId,
  } = useCanvasStore();

  const generate = useCallback(
    async (prompt: string, style?: string, mode: 'text-to-image' | 'image-to-image' = 'text-to-image') => {
      setIsGenerating(true);

      // Create placeholder
      const placeholderId = uuidv4();
      const cx = (window.innerWidth / 2 - viewportX) / zoom;
      const cy = (window.innerHeight / 2 - viewportY) / zoom;

      addObject({
        id: placeholderId,
        type: 'ai-image',
        x: cx - 256,
        y: cy - 256,
        width: 512,
        height: 512,
        rotation: 0,
        locked: false,
        zIndex: getMaxZIndex() + 1,
        prompt,
        style,
        src: '', // empty = loading
      });

      try {
        const body: GenerateRequest = {
          mode,
          prompt,
          style,
          width: 1024,
          height: 1024,
        };

        if (mode === 'image-to-image' && sourceImageId) {
          const sourceObj = objects.get(sourceImageId);
          if (sourceObj?.src) {
            // If it's a URL, fetch and convert to base64
            if (sourceObj.src.startsWith('/') || sourceObj.src.startsWith('http')) {
              const res = await fetch(sourceObj.src);
              const blob = await res.blob();
              const reader = new FileReader();
              const base64 = await new Promise<string>((resolve) => {
                reader.onload = () => resolve((reader.result as string).split(',')[1]);
                reader.readAsDataURL(blob);
              });
              body.sourceImageBase64 = base64;
            } else {
              body.sourceImageBase64 = sourceObj.src;
            }
          }
        }

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        const data = await res.json();

        if (data.success && data.imageBase64) {
          const src = `data:image/png;base64,${data.imageBase64}`;
          // Update placeholder with actual image
          addObject({
            id: placeholderId,
            type: 'ai-image',
            x: cx - 256,
            y: cy - 256,
            width: 512,
            height: 512,
            rotation: 0,
            locked: false,
            zIndex: getMaxZIndex() + 1,
            prompt,
            style,
            src,
          });

          addToHistory({
            id: uuidv4(),
            imageBase64: data.imageBase64,
            prompt,
            style,
            timestamp: Date.now(),
          });

          toast.success('Image generated');
        } else {
          // Remove placeholder on error
          toast.error(data.error || 'Generation failed');
        }
      } catch {
        toast.error('Generation failed');
      } finally {
        setIsGenerating(false);
      }
    },
    [addObject, objects, getMaxZIndex, viewportX, viewportY, zoom, setIsGenerating, addToHistory, sourceImageId]
  );

  return { generate };
}
