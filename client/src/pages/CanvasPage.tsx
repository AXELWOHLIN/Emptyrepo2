import { useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import type { CanvasObject } from '@ai-canvas/shared';
import { useYjs } from '../hooks/useYjs';
import { useImageUpload } from '../hooks/useImageUpload';
import { useAIGeneration } from '../hooks/useAIGeneration';
import { useCanvasStore } from '../store/canvasStore';
import Canvas from '../components/Canvas/Canvas';
import TopBar from '../components/TopBar/TopBar';
import Toolbar from '../components/Toolbar/Toolbar';
import AIPanel from '../components/AIPanel/AIPanel';

export default function CanvasPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    objects, connected, awareness,
    addObject, updateObject, deleteObject, updateCursor,
  } = useYjs(roomId || 'default');

  const getMaxZIndex = useCallback(() => {
    let max = 0;
    objects.forEach((obj) => {
      if (obj.zIndex > max) max = obj.zIndex;
    });
    return max;
  }, [objects]);

  const { uploadFile } = useImageUpload(addObject, getMaxZIndex);
  const { generate } = useAIGeneration(addObject, objects, getMaxZIndex);

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => uploadFile(file));
    }
    e.target.value = '';
  };

  const handleAddHistoryImage = (imageBase64: string) => {
    const { viewportX, viewportY, zoom } = useCanvasStore.getState();
    const cx = (window.innerWidth / 2 - viewportX) / zoom;
    const cy = (window.innerHeight / 2 - viewportY) / zoom;

    addObject({
      id: uuidv4(),
      type: 'ai-image',
      x: cx - 256,
      y: cy - 256,
      width: 512,
      height: 512,
      rotation: 0,
      locked: false,
      zIndex: getMaxZIndex() + 1,
      src: `data:image/png;base64,${imageBase64}`,
    });
  };

  return (
    <div className="h-full flex flex-col">
      <TopBar roomId={roomId || ''} connected={connected} awareness={awareness} />
      <div className="flex-1 flex relative overflow-hidden">
        <Toolbar onImageClick={handleImageClick} />
        <Canvas
          objects={objects}
          addObject={addObject}
          updateObject={updateObject}
          deleteObject={deleteObject}
          updateCursor={updateCursor}
          awareness={awareness}
          onFileDrop={uploadFile}
        />
        <AIPanel onGenerate={generate} onAddHistoryImage={handleAddHistoryImage} />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
