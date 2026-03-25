import type { CursorInfo } from '../../types/canvas';

type Props = {
  cursor: CursorInfo;
};

export function RemoteCursor({ cursor }: Props) {
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: cursor.x,
        top: cursor.y,
        transform: 'translate(-2px, -2px)',
        zIndex: 999999,
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path
          d="M3 3L10 17L12.5 10.5L19 8L3 3Z"
          fill={cursor.color}
          stroke="white"
          strokeWidth="1"
        />
      </svg>
      <div
        className="absolute left-4 top-4 px-1.5 py-0.5 rounded text-[10px] text-white whitespace-nowrap"
        style={{ backgroundColor: cursor.color }}
      >
        {cursor.name}
      </div>
    </div>
  );
}
