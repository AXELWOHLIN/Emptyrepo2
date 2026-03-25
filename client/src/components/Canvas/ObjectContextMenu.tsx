import * as ContextMenu from '@radix-ui/react-context-menu';
import { STICKY_COLORS } from '@ai-canvas/shared';
import type { CanvasObject } from '@ai-canvas/shared';

interface Props {
  obj: CanvasObject;
  children: React.ReactNode;
  onUpdate: (updates: Partial<CanvasObject>) => void;
  onDelete: (id: string) => void;
  maxZIndex: number;
}

export default function ObjectContextMenu({ obj, children, onUpdate, onDelete, maxZIndex }: Props) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className="bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[160px] z-[100000]">
          {obj.type === 'sticky' && (
            <>
              <ContextMenu.Label className="px-3 py-1 text-xs text-gray-400">Color</ContextMenu.Label>
              <div className="flex gap-1 px-3 py-1">
                {STICKY_COLORS.map((c) => (
                  <button
                    key={c.value}
                    className="w-5 h-5 rounded-full border border-gray-300 hover:scale-110 transition-transform"
                    style={{
                      backgroundColor: c.value,
                      outline: obj.color === c.value ? '2px solid #3b82f6' : 'none',
                      outlineOffset: 1,
                    }}
                    onClick={() => onUpdate({ color: c.value })}
                  />
                ))}
              </div>
              <ContextMenu.Separator className="h-px bg-gray-200 my-1" />
            </>
          )}

          {(obj.type === 'image' || obj.type === 'ai-image') && (
            <>
              <ContextMenu.Item
                className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer outline-none"
                onSelect={() => onUpdate({ locked: !obj.locked })}
              >
                {obj.locked ? 'Unpin' : 'Pin in place'}
              </ContextMenu.Item>
              <ContextMenu.Separator className="h-px bg-gray-200 my-1" />
            </>
          )}

          <ContextMenu.Item
            className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer outline-none"
            onSelect={() => onUpdate({ zIndex: maxZIndex + 1 })}
          >
            Bring to front
          </ContextMenu.Item>
          <ContextMenu.Item
            className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer outline-none"
            onSelect={() => onUpdate({ zIndex: 0 })}
          >
            Send to back
          </ContextMenu.Item>

          <ContextMenu.Separator className="h-px bg-gray-200 my-1" />

          <ContextMenu.Item
            className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer outline-none"
            onSelect={() => onDelete(obj.id)}
          >
            Delete
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
