import { useState, useRef, useEffect } from 'react';
import type { CanvasObject } from '@ai-canvas/shared';
import { STICKY_COLORS } from '@ai-canvas/shared';

interface Props {
  obj: CanvasObject;
  isSelected: boolean;
  onUpdate: (updates: Partial<CanvasObject>) => void;
  onSelect: (id: string, multi?: boolean) => void;
  zoom: number;
}

export default function StickyNote({ obj, isSelected, onUpdate, onSelect, zoom }: Props) {
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const dragStart = useRef({ x: 0, y: 0, objX: 0, objY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    if (editing && textRef.current) {
      textRef.current.focus();
      textRef.current.select();
    }
  }, [editing]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (editing || obj.locked) return;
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
    setResizing(true);
    resizeStart.current = { x: e.clientX, y: e.clientY, w: obj.width, h: obj.height };

    const handleMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - resizeStart.current.x) / zoom;
      const dy = (ev.clientY - resizeStart.current.y) / zoom;
      onUpdate({
        width: Math.max(100, resizeStart.current.w + dx),
        height: Math.max(60, resizeStart.current.h + dy),
      });
    };

    const handleUp = () => {
      setResizing(false);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  return (
    <div
      className="absolute shadow-lg rounded-md select-none"
      style={{
        left: obj.x,
        top: obj.y,
        width: obj.width,
        height: obj.height,
        backgroundColor: obj.color || STICKY_COLORS[0].value,
        zIndex: obj.zIndex,
        cursor: editing ? 'text' : dragging ? 'grabbing' : 'grab',
        outline: isSelected ? '2px solid #3b82f6' : 'none',
        outlineOffset: 2,
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
    >
      {editing ? (
        <textarea
          ref={textRef}
          className="w-full h-full p-3 bg-transparent border-none outline-none resize-none text-sm text-gray-800"
          value={obj.text || ''}
          onChange={(e) => onUpdate({ text: e.target.value })}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditing(false);
          }}
        />
      ) : (
        <div className="w-full h-full p-3 text-sm text-gray-800 overflow-hidden whitespace-pre-wrap">
          {obj.text || 'Double-click to edit'}
        </div>
      )}

      {/* Resize handle */}
      {isSelected && (
        <div
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
          style={{
            background: 'linear-gradient(135deg, transparent 50%, #3b82f6 50%)',
            borderBottomRightRadius: 6,
          }}
          onMouseDown={handleResizeStart}
        />
      )}
    </div>
  );
}
