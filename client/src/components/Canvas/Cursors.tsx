import { useEffect, useState } from 'react';
import type { Awareness } from 'y-protocols/awareness';

interface CursorInfo {
  clientId: number;
  name: string;
  color: string;
  x: number;
  y: number;
}

interface Props {
  awareness: Awareness | null;
}

export default function Cursors({ awareness }: Props) {
  const [cursors, setCursors] = useState<CursorInfo[]>([]);

  useEffect(() => {
    if (!awareness) return;

    const update = () => {
      const states = awareness.getStates();
      const localId = awareness.clientID;
      const result: CursorInfo[] = [];

      states.forEach((state, clientId) => {
        if (clientId === localId) return;
        if (!state.cursor || !state.user) return;
        result.push({
          clientId,
          name: state.user.name || 'Anonymous',
          color: state.user.color || '#666',
          x: state.cursor.x,
          y: state.cursor.y,
        });
      });

      setCursors(result);
    };

    awareness.on('change', update);
    return () => {
      awareness.off('change', update);
    };
  }, [awareness]);

  return (
    <>
      {cursors.map((c) => (
        <div
          key={c.clientId}
          className="absolute pointer-events-none"
          style={{ left: c.x, top: c.y, zIndex: 999999 }}
        >
          {/* Cursor arrow */}
          <svg
            width="16"
            height="20"
            viewBox="0 0 16 20"
            fill="none"
            style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }}
          >
            <path
              d="M0 0L16 12H6L3 20L0 0Z"
              fill={c.color}
            />
          </svg>
          {/* Name label */}
          <div
            className="absolute left-4 top-4 text-xs text-white px-1.5 py-0.5 rounded whitespace-nowrap"
            style={{ backgroundColor: c.color }}
          >
            {c.name}
          </div>
        </div>
      ))}
    </>
  );
}
