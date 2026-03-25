import { useState, useRef } from 'react';
import { Loader2, Lock } from 'lucide-react';
import type { CanvasObject } from '@ai-canvas/shared';

interface Props {
  obj: CanvasObject;
  isSelected: boolean;
  onUpdate: (updates: Partial<CanvasObject>) => void;
  onSelect: (id: string, multi?: boolean) => void;
  zoom: number;
}

export default function ImageObject({ obj, isSelected, onUpdate, onSelect, zoom }: Props) {
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, objX: 0, objY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const isLoading = obj.type === 'ai-image' && !obj.src;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (obj.locked) {
      onSelect(obj.id, e.shiftKey);
      e.stopPropagation();
      return;
    }
    e.stopPropagation();
    onSelect(obj.id, e.shiftKey);
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, objX: obj.x, objY: obj.y };

    const handleMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - dragStart.current.x) / zoom;
      const dy = (ev.clientY - dragStart.current.y) / zoom;
      onUpdate({ x: dragStart.current.objX + dx, y: dragStart.current.objY + dy });
    };

    const handleUp = () => {
      setDragging(false);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    resizeStart.current = { x: e.clientX, y: e.clientY, w: obj.width, h: obj.height };

    const aspect = obj.width / obj.height;
    const handleMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - resizeStart.current.x) / zoom;
      const newWidth = Math.max(50, resizeStart.current.w + dx);
      onUpdate({ width: newWidth, height: newWidth / aspect });
    };

    const handleUp = () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  return (
    <div
      className="absolute select-none"
      style={{
        left: obj.x,
        top: obj.y,
        width: obj.width,
        height: obj.height,
        zIndex: obj.zIndex,
        cursor: obj.locked ? 'default' : dragging ? 'grabbing' : 'grab',
        outline: isSelected ? '2px solid #3b82f6' : 'none',
        outlineOffset: 2,
      }}
      onMouseDown={handleMouseDown}
    >
      {isLoading ? (
        <div className="w-full h-full bg-gray-100 rounded-lg flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <span className="text-xs text-gray-500">Generating...</span>
          {obj.prompt && (
            <span className="text-xs text-gray-400 px-4 text-center truncate max-w-full">
              "{obj.prompt}"
            </span>
          )}
        </div>
      ) : (
        <img
          src={obj.src}
          alt={obj.prompt || 'Canvas image'}
          className="w-full h-full object-cover rounded-lg shadow-md"
          draggable={false}
        />
      )}

      {obj.locked && (
        <div className="absolute top-1 right-1 bg-white/80 rounded-full p-1">
          <Lock className="w-3 h-3 text-gray-500" />
        </div>
      )}

      {/* Resize handles */}
      {isSelected && !obj.locked && (
        <>
          <div
            className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-blue-500 rounded-full cursor-se-resize"
            onMouseDown={handleResizeStart}
          />
          <div className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-blue-500 rounded-full" />
          <div className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-blue-500 rounded-full" />
          <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-blue-500 rounded-full" />
        </>
      )}
    </div>
  );
}
