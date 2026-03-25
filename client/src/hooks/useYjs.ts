import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { encoding, decoding } from 'lib0';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as syncProtocol from 'y-protocols/sync';
import type { CanvasObject } from '@ai-canvas/shared';

const messageSync = 0;
const messageAwareness = 1;

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

function getRandomName() {
  const adjectives = ['Creative', 'Bold', 'Swift', 'Bright', 'Calm'];
  const nouns = ['Designer', 'Architect', 'Artist', 'Builder', 'Maker'];
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
}

export function useYjs(roomId: string) {
  const docRef = useRef<Y.Doc | null>(null);
  const awarenessRef = useRef<awarenessProtocol.Awareness | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [objects, setObjects] = useState<Map<string, CanvasObject>>(new Map());
  const nameRef = useRef(getRandomName());
  const colorRef = useRef(COLORS[Math.floor(Math.random() * COLORS.length)]);

  useEffect(() => {
    const doc = new Y.Doc();
    const awareness = new awarenessProtocol.Awareness(doc);
    docRef.current = doc;
    awarenessRef.current = awareness;

    awareness.setLocalStateField('user', {
      name: nameRef.current,
      color: colorRef.current,
    });

    const yObjects = doc.getMap<CanvasObject>('objects');

    const updateObjects = () => {
      const map = new Map<string, CanvasObject>();
      yObjects.forEach((val, key) => {
        map.set(key, val);
      });
      setObjects(new Map(map));
    };

    yObjects.observeDeep(updateObjects);

    // WebSocket connection
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:3001/${roomId}`;
    let ws: WebSocket;
    let reconnectTimeout: ReturnType<typeof setTimeout>;

    function connect() {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        setConnected(true);
        // Send sync step 1
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, messageSync);
        syncProtocol.writeSyncStep1(encoder, doc);
        ws.send(encoding.toUint8Array(encoder));
        // Send awareness
        if (awareness.getLocalState() !== null) {
          const encoderAwareness = encoding.createEncoder();
          encoding.writeVarUint(encoderAwareness, messageAwareness);
          encoding.writeVarUint8Array(
            encoderAwareness,
            awarenessProtocol.encodeAwarenessUpdate(awareness, [doc.clientID])
          );
          ws.send(encoding.toUint8Array(encoderAwareness));
        }
      };

      ws.onmessage = (event) => {
        const message = new Uint8Array(event.data as ArrayBuffer);
        const decoder = decoding.createDecoder(message);
        const messageType = decoding.readVarUint(decoder);

        switch (messageType) {
          case messageSync: {
            const encoder = encoding.createEncoder();
            encoding.writeVarUint(encoder, messageSync);
            syncProtocol.readSyncMessage(decoder, encoder, doc, ws);
            if (encoding.length(encoder) > 1) {
              ws.send(encoding.toUint8Array(encoder));
            }
            break;
          }
          case messageAwareness:
            awarenessProtocol.applyAwarenessUpdate(
              awareness,
              decoding.readVarUint8Array(decoder),
              ws
            );
            break;
        }
      };

      ws.onclose = () => {
        setConnected(false);
        reconnectTimeout = setTimeout(connect, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };

      // Send doc updates
      doc.on('update', (update: Uint8Array, origin: unknown) => {
        if (origin === ws) return;
        if (ws.readyState === WebSocket.OPEN) {
          const encoder = encoding.createEncoder();
          encoding.writeVarUint(encoder, messageSync);
          syncProtocol.writeUpdate(encoder, update);
          ws.send(encoding.toUint8Array(encoder));
        }
      });

      // Send awareness updates
      awareness.on('update', ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }) => {
        const changedClients = added.concat(updated, removed);
        if (ws.readyState === WebSocket.OPEN) {
          const encoder = encoding.createEncoder();
          encoding.writeVarUint(encoder, messageAwareness);
          encoding.writeVarUint8Array(
            encoder,
            awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
          );
          ws.send(encoding.toUint8Array(encoder));
        }
      });
    }

    connect();

    return () => {
      clearTimeout(reconnectTimeout);
      yObjects.unobserveDeep(updateObjects);
      awareness.destroy();
      doc.destroy();
      if (ws) ws.close();
    };
  }, [roomId]);

  const addObject = useCallback((obj: CanvasObject) => {
    if (!docRef.current) return;
    const yObjects = docRef.current.getMap<CanvasObject>('objects');
    yObjects.set(obj.id, obj);
  }, []);

  const updateObject = useCallback((id: string, updates: Partial<CanvasObject>) => {
    if (!docRef.current) return;
    const yObjects = docRef.current.getMap<CanvasObject>('objects');
    const existing = yObjects.get(id);
    if (existing) {
      yObjects.set(id, { ...existing, ...updates });
    }
  }, []);

  const deleteObject = useCallback((id: string) => {
    if (!docRef.current) return;
    const yObjects = docRef.current.getMap<CanvasObject>('objects');
    yObjects.delete(id);
  }, []);

  const updateCursor = useCallback((x: number, y: number) => {
    if (!awarenessRef.current) return;
    awarenessRef.current.setLocalStateField('cursor', { x, y });
  }, []);

  return {
    doc: docRef.current,
    awareness: awarenessRef.current,
    connected,
    objects,
    addObject,
    updateObject,
    deleteObject,
    updateCursor,
    userName: nameRef.current,
    userColor: colorRef.current,
  };
}
