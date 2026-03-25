import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

const messageSync = 0;
const messageAwareness = 1;

const docs = new Map<string, { doc: Y.Doc; awareness: awarenessProtocol.Awareness; conns: Set<WebSocket> }>();

function getRoom(roomId: string) {
  let room = docs.get(roomId);
  if (!room) {
    const doc = new Y.Doc();
    const awareness = new awarenessProtocol.Awareness(doc);
    room = { doc, awareness, conns: new Set() };
    docs.set(roomId, room);
  }
  return room;
}

function send(conn: WebSocket, data: Uint8Array) {
  if (conn.readyState === WebSocket.OPEN) {
    conn.send(data);
  }
}

export function setupYjsWebSocket(wss: WebSocketServer) {
  wss.on('connection', (conn: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const roomId = url.searchParams.get('room') || 'default';
    const room = getRoom(roomId);

    room.conns.add(conn);

    // Send sync step 1
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, room.doc);
    send(conn, encoding.toUint8Array(encoder));

    // Send current awareness states
    const awarenessStates = awarenessProtocol.encodeAwarenessUpdate(
      room.awareness,
      Array.from(room.awareness.getStates().keys())
    );
    const awarenessEncoder = encoding.createEncoder();
    encoding.writeVarUint(awarenessEncoder, messageAwareness);
    encoding.writeVarUint8Array(awarenessEncoder, awarenessStates);
    send(conn, encoding.toUint8Array(awarenessEncoder));

    conn.on('message', (data: Buffer) => {
      const message = new Uint8Array(data);
      const decoder = decoding.createDecoder(message);
      const messageType = decoding.readVarUint(decoder);

      switch (messageType) {
        case messageSync: {
          const responseEncoder = encoding.createEncoder();
          encoding.writeVarUint(responseEncoder, messageSync);
          syncProtocol.readSyncMessage(decoder, responseEncoder, room.doc, conn);
          if (encoding.length(responseEncoder) > 1) {
            send(conn, encoding.toUint8Array(responseEncoder));
          }
          break;
        }
        case messageAwareness: {
          const update = decoding.readVarUint8Array(decoder);
          awarenessProtocol.applyAwarenessUpdate(room.awareness, update, conn);
          // Broadcast awareness to all other clients
          const encoder = encoding.createEncoder();
          encoding.writeVarUint(encoder, messageAwareness);
          encoding.writeVarUint8Array(encoder, update);
          const encoded = encoding.toUint8Array(encoder);
          room.conns.forEach((c) => {
            if (c !== conn) send(c, encoded);
          });
          break;
        }
      }
    });

    // Listen for doc updates and broadcast
    const updateHandler = (update: Uint8Array, origin: unknown) => {
      if (origin === conn) return;
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeUpdate(encoder, update);
      const encoded = encoding.toUint8Array(encoder);
      room.conns.forEach((c) => {
        if (c !== conn) send(c, encoded);
      });
    };
    room.doc.on('update', updateHandler);

    conn.on('close', () => {
      room.conns.delete(conn);
      room.doc.off('update', updateHandler);
      awarenessProtocol.removeAwarenessStates(room.awareness, [room.doc.clientID], null);
      if (room.conns.size === 0) {
        room.doc.destroy();
        room.awareness.destroy();
        docs.delete(roomId);
      }
    });
  });
}
