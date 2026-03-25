import { useRef, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { v4 as uuidv4 } from 'uuid';
import type { CanvasObject } from '@ai-canvas/shared';
import { STICKY_COLORS } from '@ai-canvas/shared';
import { useCanvasStore } from '../../store/canvasStore';
import StickyNote from './StickyNote';
import ImageObject from './ImageObject';
import ObjectContextMenu from './ObjectContextMenu';
import Cursors from './Cursors';
import type { Awareness } from 'y-protocols/awareness';

interface Props {
  objects: Map<string, CanvasObject>;
  addObject: (obj: CanvasObject) => void;
  updateObject: (id: string, updates: Partial<CanvasObject>) => void;
  deleteObject: (id: string) => void;
  updateCursor: (x: number, y: number) => void;
  awareness: Awareness | null;
  onFileDrop: (file: File, x: number, y: number) => void;
}

export default function Canvas({
  objects,
  addObject,
  updateObject,
  deleteObject,
  updateCursor,
  awareness,
  onFileDrop,
}: Props) {
  const {
    viewportX, viewportY, zoom,
    activeTool, selectedIds,
    selectObject, clearSelection,
    pan, setZoom,
  } = useCanvasStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });

  const maxZIndex = useCallback(() => {
    let max = 0;
    objects.forEach((obj) => {
      if (obj.zIndex > max) max = obj.zIndex;
    });
    return max;
  }, [objects]);

  // Mouse move for cursor broadcasting
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!containerRef.current) return;
      const canvasX = (e.clientX - viewportX) / zoom;
      const canvasY = (e.clientY - viewportY) / zoom;
      updateCursor(canvasX, canvasY);

      if (isPanning.current) {
        const dx = e.clientX - panStart.current.x;
        const dy = e.clientY - panStart.current.y;
        pan(dx, dy);
        panStart.current = { x: e.clientX, y: e.clientY };
      }
    },
    [viewportX, viewportY, zoom, updateCursor, pan]
  );

  // Pan handling
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Middle click or pan tool
      if (e.button === 1 || (e.button === 0 && activeTool === 'pan')) {
        isPanning.current = true;
        panStart.current = { x: e.clientX, y: e.clientY };
        e.preventDefault();
        return;
      }

      if (e.button !== 0) return;

      // Click on canvas background
      if (e.target === containerRef.current || e.target === containerRef.current?.firstChild) {
        if (activeTool === 'sticky') {
          const canvasX = (e.clientX - viewportX) / zoom;
          const canvasY = (e.clientY - viewportY) / zoom;
          addObject({
            id: uuidv4(),
            type: 'sticky',
            x: canvasX,
            y: canvasY,
            width: 200,
            height: 150,
            rotation: 0,
            locked: false,
            zIndex: maxZIndex() + 1,
            text: '',
            color: STICKY_COLORS[0].value,
          });
        } else {
          clearSelection();
        }
      }
    },
    [activeTool, viewportX, viewportY, zoom, addObject, clearSelection, maxZIndex]
  );

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Zoom with scroll
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      const newZoom = zoom * (1 + delta);
      setZoom(newZoom, e.clientX, e.clientY);
    },
    [zoom, setZoom]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        selectedIds.forEach((id) => deleteObject(id));
        clearSelection();
      }
      if (e.key === 'Escape') clearSelection();
      if (e.key === 'v') useCanvasStore.getState().setTool('select');
      if (e.key === 'h') useCanvasStore.getState().setTool('pan');
      if (e.key === 's' && !e.metaKey && !e.ctrlKey) useCanvasStore.getState().setTool('sticky');
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedIds, deleteObject, clearSelection]);

  // Clipboard paste
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            onFileDrop(file, window.innerWidth / 2, window.innerHeight / 2);
          }
        }
      }
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [onFileDrop]);

  // Dropzone
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    noClick: true,
    noKeyboard: true,
    accept: { 'image/png': [], 'image/jpeg': [], 'image/webp': [] },
    onDrop: (files, _rejected, event) => {
      const e = event as unknown as React.DragEvent;
      const x = e?.clientX ?? window.innerWidth / 2;
      const y = e?.clientY ?? window.innerHeight / 2;
      files.forEach((file) => onFileDrop(file, x, y));
    },
  });

  // Sort objects by zIndex
  const sortedObjects = Array.from(objects.values()).sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden bg-gray-50"
      style={{ cursor: activeTool === 'pan' ? 'grab' : 'default' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      {...getRootProps()}
    >
      <input {...getInputProps()} />

      {/* Drop overlay */}
      {isDragActive && (
        <div className="absolute inset-0 z-50 bg-blue-500/10 border-2 border-dashed border-blue-500 flex items-center justify-center pointer-events-none">
          <span className="text-blue-600 text-lg font-medium bg-white/90 px-4 py-2 rounded-lg">
            Drop image here
          </span>
        </div>
      )}

      {/* Canvas content */}
      <div
        style={{
          transform: `translate(${viewportX}px, ${viewportY}px) scale(${zoom})`,
          transformOrigin: '0 0',
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        {/* Grid dots */}
        <div
          className="absolute pointer-events-none opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle, #999 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            width: '10000px',
            height: '10000px',
            left: '-5000px',
            top: '-5000px',
          }}
        />

        {/* Canvas objects */}
        {sortedObjects.map((obj) => {
          const isSelected = selectedIds.has(obj.id);

          const content =
            obj.type === 'sticky' ? (
              <StickyNote
                obj={obj}
                isSelected={isSelected}
                onUpdate={(updates) => updateObject(obj.id, updates)}
                onSelect={selectObject}
                zoom={zoom}
              />
            ) : (
              <ImageObject
                obj={obj}
                isSelected={isSelected}
                onUpdate={(updates) => updateObject(obj.id, updates)}
                onSelect={selectObject}
                zoom={zoom}
              />
            );

          return (
            <ObjectContextMenu
              key={obj.id}
              obj={obj}
              onUpdate={(updates) => updateObject(obj.id, updates)}
              onDelete={deleteObject}
              maxZIndex={maxZIndex()}
            >
              {content}
            </ObjectContextMenu>
          );
        })}

        {/* Remote cursors */}
        <Cursors awareness={awareness} />
      </div>

      {/* Zoom indicator */}
      <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur-sm px-2 py-1 rounded text-xs text-gray-500 pointer-events-none">
        {Math.round(zoom * 100)}%
      </div>
    </div>
  );
}
