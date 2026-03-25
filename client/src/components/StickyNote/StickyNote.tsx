import { useRef, useState, useCallback, useEffect } from 'react';
import { STICKY_COLORS } from '../../types/canvas';
import type { CanvasObject } from '../../types/canvas';

type Props = {
  object: CanvasObject;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<CanvasObject>) => void;
  onDelete: () => void;
};

export function StickyNote({ object, isSelected, onSelect, onUpdate, onDelete }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dragStart = useRef({ x: 0, y: 0, objX: 0, objY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  // Drag handling
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (isEditing || object.locked) return;
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, objX: object.x, objY: object.y };
  }, [isEditing, object.locked, object.x, object.y, onSelect]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent) => {
      const zoom = document.querySelector<HTMLDivElement>('[data-canvas-transform]')?.style.transform;
      const scale = zoom ? parseFloat(zoom.match(/scale\(([\d.]+)\)/)?.[1] || '1') : 1;
      const dx = (e.clientX - dragStart.current.x) / scale;
      const dy = (e.clientY - dragStart.current.y) / scale;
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
        width: Math.max(100, resizeStart.current.w + dx),
        height: Math.max(80, resizeStart.current.h + dy),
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

  // Double-click to edit
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setTimeout(() => textareaRef.current?.focus(), 0);
  }, []);

  const handleTextBlur = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({ text: e.target.value });
  }, [onUpdate]);

  return (
    <div
      className="absolute group"
      style={{
        left: object.x,
        top: object.y,
        width: object.width,
        height: object.height,
        zIndex: object.zIndex,
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
    >
      {/* Sticky note body */}
      <div
        className={`w-full h-full rounded-sm shadow-md flex flex-col transition-shadow ${
          isSelected ? 'ring-2 ring-blue-500 shadow-lg' : ''
        }`}
        style={{ backgroundColor: object.color || STICKY_COLORS[0] }}
      >
        {/* Color picker (shown when selected) */}
        {isSelected && (
          <div className="absolute -top-8 left-0 flex gap-1 bg-white rounded-md shadow-md p-1">
            {STICKY_COLORS.map((color) => (
              <button
                key={color}
                className={`w-5 h-5 rounded-full border-2 ${
                  object.color === color ? 'border-gray-600' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate({ color });
                }}
              />
            ))}
            <button
              className="w-5 h-5 rounded-full border border-gray-300 flex items-center justify-center text-gray-400 text-xs hover:bg-red-100 hover:text-red-500"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete"
            >
              ×
            </button>
          </div>
        )}

        {/* Text area */}
        <textarea
          ref={textareaRef}
          value={object.text || ''}
          onChange={handleTextChange}
          onBlur={handleTextBlur}
          readOnly={!isEditing}
          className={`w-full h-full p-3 bg-transparent resize-none outline-none text-sm leading-relaxed ${
            isEditing ? 'cursor-text' : 'cursor-move pointer-events-none'
          }`}
          style={{ color: '#374151' }}
          placeholder="Type here..."
        />
      </div>

      {/* Resize handle */}
      {isSelected && !object.locked && (
        <div
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
          onMouseDown={handleResizeStart}
        >
          <svg viewBox="0 0 16 16" className="w-4 h-4 text-gray-400">
            <path d="M14 14L8 14L14 8Z" fill="currentColor" />
          </svg>
        </div>
      )}
    </div>
  );
}
