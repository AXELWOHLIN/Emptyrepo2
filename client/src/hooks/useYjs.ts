import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import type { CanvasObject, CursorInfo } from '../types/canvas';
import { CURSOR_COLORS } from '../types/canvas';
import { useCanvasStore } from '../store/canvasStore';

const WS_URL = import.meta.env.VITE_WS_URL || `ws://${window.location.hostname}:3001`;

export function useYjs(roomId: string) {
  const docRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const [objects, setObjects] = useState<CanvasObject[]>([]);
  const [cursors, setCursors] = useState<CursorInfo[]>([]);
  const [connected, setConnected] = useState(false);
  const userName = useCanvasStore((s) => s.userName);

  useEffect(() => {
    if (!roomId) return;

    const doc = new Y.Doc();
    const provider = new WebsocketProvider(WS_URL, roomId, doc, { connect: true });
    docRef.current = doc;
    providerRef.current = provider;

    const objectsMap = doc.getMap<CanvasObject>('objects');

    // Sync objects map to local state
    const updateObjects = () => {
      const arr: CanvasObject[] = [];
      objectsMap.forEach((obj, _key) => {
        arr.push(obj);
      });
      arr.sort((a, b) => a.zIndex - b.zIndex);
      setObjects(arr);
    };

    objectsMap.observe(updateObjects);
    updateObjects();

    // Connection status
    provider.on('status', (event: { status: string }) => {
      setConnected(event.status === 'connected');
    });

    // Awareness (cursors)
    const colorIndex = Math.floor(Math.random() * CURSOR_COLORS.length);
    provider.awareness.setLocalStateField('user', {
      name: userName || 'Anonymous',
      color: CURSOR_COLORS[colorIndex],
    });

    const updateCursors = () => {
      const states = provider.awareness.getStates();
      const cursorList: CursorInfo[] = [];
      states.forEach((state, clientId) => {
        if (clientId === doc.clientID) return;
        if (state.cursor && state.user) {
          cursorList.push({
            id: String(clientId),
            name: state.user.name,
            color: state.user.color,
            x: state.cursor.x,
            y: state.cursor.y,
          });
        }
      });
      setCursors(cursorList);
    };

    provider.awareness.on('change', updateCursors);

    return () => {
      objectsMap.unobserve(updateObjects);
      provider.awareness.off('change', updateCursors);
      provider.disconnect();
      doc.destroy();
      docRef.current = null;
      providerRef.current = null;
    };
  }, [roomId, userName]);

  const addObject = useCallback((obj: CanvasObject) => {
    const doc = docRef.current;
    if (!doc) return;
    const objectsMap = doc.getMap<CanvasObject>('objects');
    objectsMap.set(obj.id, obj);
  }, []);

  const updateObject = useCallback((id: string, updates: Partial<CanvasObject>) => {
    const doc = docRef.current;
    if (!doc) return;
    const objectsMap = doc.getMap<CanvasObject>('objects');
    const existing = objectsMap.get(id);
    if (existing) {
      objectsMap.set(id, { ...existing, ...updates });
    }
  }, []);

  const deleteObject = useCallback((id: string) => {
    const doc = docRef.current;
    if (!doc) return;
    const objectsMap = doc.getMap<CanvasObject>('objects');
    objectsMap.delete(id);
  }, []);

  const updateCursorPosition = useCallback((x: number, y: number) => {
    const provider = providerRef.current;
    if (!provider) return;
    provider.awareness.setLocalStateField('cursor', { x, y });
  }, []);

  const getMaxZIndex = useCallback((): number => {
    const doc = docRef.current;
    if (!doc) return 0;
    const objectsMap = doc.getMap<CanvasObject>('objects');
    let max = 0;
    objectsMap.forEach((obj) => {
      if (obj.zIndex > max) max = obj.zIndex;
    });
    return max;
  }, []);

  return {
    objects,
    cursors,
    connected,
    addObject,
    updateObject,
    deleteObject,
    updateCursorPosition,
    getMaxZIndex,
  };
}
