import { useRef, useCallback, useState, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { useYjs } from '../../hooks/useYjs';
import { generateId } from '../../lib/utils';
import { StickyNote } from '../StickyNote/StickyNote';
import { ImageObject } from '../ImageObject/ImageObject';
import { RemoteCursor } from './RemoteCursor';
import { STICKY_COLORS } from '../../types/canvas';
import type { CanvasObject } from '../../types/canvas';
import { clamp } from '../../lib/utils';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;

export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  const {
    panX, panY, zoom, setPan, setZoom,
    activeTool, setActiveTool, selectedObjectId, setSelectedObjectId,
    roomId,
  } = useCanvasStore();

  const { objects, cursors, addObject, updateObject, deleteObject, updateCursorPosition, getMaxZIndex } = useYjs(roomId);

  // Handle mouse down
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target !== containerRef.current && activeTool !== 'pan') return;

    if (activeTool === 'pan' || e.button === 1) {
      isPanning.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      e.preventDefault();
      return;
    }

    if (activeTool === 'sticky') {
      const rect = containerRef.current!.getBoundingClientRect();
      const x = (e.clientX - rect.left - panX) / zoom;
      const y = (e.clientY - rect.top - panY) / zoom;
      const newSticky: CanvasObject = {
        id: generateId(),
        type: 'sticky',
        x, y,
        width: 200, height: 200,
        rotation: 0,
        locked: false,
        zIndex: getMaxZIndex() + 1,
        text: '',
        color: STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)],
      };
      addObject(newSticky);
      setSelectedObjectId(newSticky.id);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'select' && e.target === containerRef.current) {
      setSelectedObjectId(null);
    }
  }, [activeTool, panX, panY, zoom, addObject, getMaxZIndex, setSelectedObjectId, setActiveTool, setPan]);

  // Handle mouse move
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      setPan(panX + dx, panY + dy);
      lastMouse.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Update cursor position for remote awareness
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const x = (e.clientX - rect.left - panX) / zoom;
      const y = (e.clientY - rect.top - panY) / zoom;
      updateCursorPosition(x, y);
    }
  }, [panX, panY, zoom, setPan, updateCursorPosition]);

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Handle wheel for zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current!.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = clamp(zoom * zoomFactor, MIN_ZOOM, MAX_ZOOM);

    // Zoom toward mouse position
    const newPanX = mouseX - (mouseX - panX) * (newZoom / zoom);
    const newPanY = mouseY - (mouseY - panY) * (newZoom / zoom);

    setZoom(newZoom);
    setPan(newPanX, newPanY);
  }, [zoom, panX, panY, setZoom, setPan]);

  // Handle paste for images
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;

          const reader = new FileReader();
          reader.onload = () => {
            const src = reader.result as string;
            const newImage: CanvasObject = {
              id: generateId(),
              type: 'image',
              x: (-panX + 400) / zoom,
              y: (-panY + 300) / zoom,
              width: 300, height: 300,
              rotation: 0,
              locked: false,
              zIndex: getMaxZIndex() + 1,
              src,
            };
            addObject(newImage);
          };
          reader.readAsDataURL(file);
          e.preventDefault();
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [panX, panY, zoom, addObject, getMaxZIndex]);

  // Handle drop for images
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 10 * 1024 * 1024) continue; // 10MB limit

      const reader = new FileReader();
      reader.onload = () => {
        const rect = containerRef.current!.getBoundingClientRect();
        const x = (e.clientX - rect.left - panX) / zoom;
        const y = (e.clientY - rect.top - panY) / zoom;
        const src = reader.result as string;
        const newImage: CanvasObject = {
          id: generateId(),
          type: 'image',
          x, y,
          width: 300, height: 300,
          rotation: 0,
          locked: false,
          zIndex: getMaxZIndex() + 1,
          src,
        };
        addObject(newImage);
      };
      reader.readAsDataURL(file);
    }
  }, [panX, panY, zoom, addObject, getMaxZIndex]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedObjectId) {
          deleteObject(selectedObjectId);
          setSelectedObjectId(null);
        }
      }
      if (e.key === 'Escape') {
        setSelectedObjectId(null);
        setActiveTool('select');
      }
      if (e.key === 'v') setActiveTool('select');
      if (e.key === 'h') setActiveTool('pan');
      if (e.key === 's' && !e.ctrlKey && !e.metaKey) setActiveTool('sticky');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedObjectId, deleteObject, setSelectedObjectId, setActiveTool]);

  const cursorStyle = activeTool === 'pan' ? 'grab' : activeTool === 'sticky' ? 'crosshair' : 'default';

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden bg-[#f8f9fa]"
      style={{ cursor: isPanning.current ? 'grabbing' : cursorStyle }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {/* Grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, #d1d5db 1px, transparent 1px)`,
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${panX}px ${panY}px`,
        }}
      />

      {/* Canvas transform layer */}
      <div
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {objects.map((obj) => {
          if (obj.type === 'sticky') {
            return (
              <StickyNote
                key={obj.id}
                object={obj}
                isSelected={selectedObjectId === obj.id}
                onSelect={() => setSelectedObjectId(obj.id)}
                onUpdate={(updates) => updateObject(obj.id, updates)}
                onDelete={() => { deleteObject(obj.id); setSelectedObjectId(null); }}
              />
            );
          }
          if (obj.type === 'image' || obj.type === 'ai-image') {
            return (
              <ImageObject
                key={obj.id}
                object={obj}
                isSelected={selectedObjectId === obj.id}
                onSelect={() => setSelectedObjectId(obj.id)}
                onUpdate={(updates) => updateObject(obj.id, updates)}
                onDelete={() => { deleteObject(obj.id); setSelectedObjectId(null); }}
              />
            );
          }
          return null;
        })}

        {/* Remote cursors */}
        {cursors.map((cursor) => (
          <RemoteCursor key={cursor.id} cursor={cursor} />
        ))}
      </div>

      {/* Zoom indicator */}
      <div className="absolute bottom-4 left-4 bg-white/80 backdrop-blur rounded px-2 py-1 text-xs text-gray-500 select-none">
        {Math.round(zoom * 100)}%
      </div>
    </div>
  );
}
