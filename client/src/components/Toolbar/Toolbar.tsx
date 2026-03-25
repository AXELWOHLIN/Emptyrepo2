import { MousePointer2, Hand, StickyNote, ImagePlus, Sparkles } from 'lucide-react';
import { useCanvasStore } from '../../store/canvasStore';
import type { Tool } from '../../types/canvas';

type ToolbarItem = { id: string; icon: React.ReactNode; label: string; shortcut: string };

const tools: ToolbarItem[] = [
  { id: 'select', icon: <MousePointer2 className="w-5 h-5" />, label: 'Select', shortcut: 'V' },
  { id: 'pan', icon: <Hand className="w-5 h-5" />, label: 'Pan', shortcut: 'H' },
  { id: 'sticky', icon: <StickyNote className="w-5 h-5" />, label: 'Sticky Note', shortcut: 'S' },
  { id: 'image', icon: <ImagePlus className="w-5 h-5" />, label: 'Upload Image', shortcut: 'I' },
  { id: 'ai', icon: <Sparkles className="w-5 h-5" />, label: 'AI Generate', shortcut: 'A' },
];

const canvasTools = new Set<string>(['select', 'pan', 'sticky']);

export function Toolbar() {
  const { activeTool, setActiveTool, toggleAIPanel, setAIPanelOpen, aiPanelOpen } = useCanvasStore();

  const handleToolClick = (id: string) => {
    if (id === 'ai') {
      toggleAIPanel();
      setActiveTool('select');
      return;
    }
    if (id === 'image') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp';
      input.multiple = true;
      input.onchange = () => {
        if (input.files) {
          const event = new CustomEvent('canvas:upload-files', { detail: { files: input.files } });
          window.dispatchEvent(event);
        }
      };
      input.click();
      return;
    }
    if (canvasTools.has(id)) {
      setActiveTool(id as Tool);
      setAIPanelOpen(false);
    }
  };

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-white rounded-xl shadow-lg flex flex-col gap-1 p-1.5 z-50">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => handleToolClick(tool.id)}
          className={`relative p-2.5 rounded-lg transition-colors group ${
            (activeTool === tool.id || (tool.id === 'ai' && aiPanelOpen))
              ? 'bg-blue-100 text-blue-600'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
          title={`${tool.label} (${tool.shortcut})`}
        >
          {tool.icon}
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            {tool.label}
            <span className="ml-1 text-gray-400">{tool.shortcut}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
