import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import type { CanvasObject } from '@ai-canvas/shared';
import { useCanvasStore } from '../store/canvasStore';

export function useImageUpload(
  addObject: (obj: CanvasObject) => void,
  getMaxZIndex: () => number
) {
  const { viewportX, viewportY, zoom } = useCanvasStore();

  const uploadFile = useCallback(
    async (file: File, dropX?: number, dropY?: number) => {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File too large (max 10MB)');
        return;
      }

      if (!file.type.match(/^image\/(png|jpe?g|webp)$/)) {
        toast.error('Unsupported format. Use PNG, JPG, or WEBP.');
        return;
      }

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();

        if (!res.ok) {
          toast.error(data.error || 'Upload failed');
          return;
        }

        // Get image dimensions
        const img = new Image();
        img.src = data.url;
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });

        const maxDim = 400;
        let width = img.naturalWidth || 300;
        let height = img.naturalHeight || 300;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width *= scale;
          height *= scale;
        }

        const canvasX = dropX !== undefined ? (dropX - viewportX) / zoom : 100;
        const canvasY = dropY !== undefined ? (dropY - viewportY) / zoom : 100;

        addObject({
          id: uuidv4(),
          type: 'image',
          x: canvasX,
          y: canvasY,
          width,
          height,
          rotation: 0,
          locked: false,
          zIndex: getMaxZIndex() + 1,
          src: data.url,
        });

        toast.success('Image uploaded');
      } catch {
        toast.error('Upload failed');
      }
    },
    [addObject, getMaxZIndex, viewportX, viewportY, zoom]
  );

  return { uploadFile };
}
