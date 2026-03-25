import { useRef, useState, useCallback, useEffect } from 'react';
import { Lock, Unlock, Trash2, Loader2 } from 'lucide-react';
import type { CanvasObject } from '../../types/canvas';

type Props = {
  object: CanvasObject;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<CanvasObject>) => void;
  onDelete: () => void;
};

export function ImageObject({ object, isSelected, onSelect, onUpdate, onDelete }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, objX: 0, objY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  // Drag handling
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (object.locked) {
      onSelect();
      e.stopPropagation();
      return;
    }
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, objX: object.x, objY: object.y };
  }, [object.locked, object.x, object.y, onSelect]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      onUpdate({ x: dragStart.current.objX + dx, y: dragStart.current.objY + dy });
    };

    const handleUp = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, onUpdate]);

  // Resize handling
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsResizing(true);
    resizeStart.current = { x: e.clientX, y: e.clientY, w: object.width, h: object.height };
  }, [object.width, object.height]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMove = (e: MouseEvent) => {
      const dx = e.clientX - resizeStart.current.x;
      const dy = e.clientY - resizeStart.current.y;
      onUpdate({
        width: Math.max(50, resizeStart.current.w + dx),
        height: Math.max(50, resizeStart.current.h + dy),
      });
    };

    const handleUp = () => setIsResizing(false);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isResizing, onUpdate]);

  return (
    <div
      className={`absolute group ${object.locked ? 'cursor-default' : 'cursor-move'}`}
      style={{
        left: object.x,
        top: object.y,
        width: object.width,
        height: object.height,
        zIndex: object.zIndex,
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Image or loading state */}
      {object.loading ? (
        <div className="w-full h-full rounded-lg bg-gray-200 flex items-center justify-center border-2 border-dashed border-gray-400">
          <div className="flex flex-col items-center gap-2 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs">Generating...</span>
          </div>
        </div>
      ) : (
        <img
          src={object.src}
          alt={object.prompt || 'Canvas image'}
          className={`w-full h-full object-cover rounded-lg shadow-md select-none ${
            isSelected ? 'ring-2 ring-blue-500' : ''
          }`}
          draggable={false}
        />
      )}

      {/* Toolbar (shown when selected) */}
      {isSelected && !object.loading && (
        <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex gap-1 bg-white rounded-md shadow-md p-1">
          <button
            className="p-1 hover:bg-gray-100 rounded text-gray-600"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate({ locked: !object.locked });
            }}
            title={object.locked ? 'Unlock' : 'Pin in place'}
          >
            {object.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button
            className="p-1 hover:bg-red-100 rounded text-gray-600 hover:text-red-500"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AI prompt badge */}
      {object.type === 'ai-image' && object.prompt && !object.loading && (
        <div className="absolute bottom-1 left-1 right-1 bg-black/60 text-white text-[10px] px-2 py-1 rounded truncate">
          {object.prompt}
        </div>
      )}

      {/* Pin indicator */}
      {object.locked && (
        <div className="absolute top-1 right-1 bg-white/80 rounded-full p-0.5">
          <Lock className="w-3 h-3 text-gray-600" />
        </div>
      )}

      {/* Resize handles */}
      {isSelected && !object.locked && (
        <>
          <div
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
            onMouseDown={handleResizeStart}
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4 text-blue-500">
              <path d="M14 14L8 14L14 8Z" fill="currentColor" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}
