import { MousePointer2, Hand, StickyNote, ImagePlus, Sparkles } from 'lucide-react';
import { useCanvasStore, type Tool } from '../../store/canvasStore';

const tools: { id: Tool; icon: typeof MousePointer2; label: string; shortcut: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Select', shortcut: 'V' },
  { id: 'pan', icon: Hand, label: 'Pan', shortcut: 'H' },
  { id: 'sticky', icon: StickyNote, label: 'Sticky Note', shortcut: 'S' },
  { id: 'image', icon: ImagePlus, label: 'Upload Image', shortcut: 'I' },
  { id: 'ai', icon: Sparkles, label: 'AI Generate', shortcut: 'A' },
];

interface Props {
  onImageClick: () => void;
}

export default function Toolbar({ onImageClick }: Props) {
  const { activeTool, setTool } = useCanvasStore();

  const handleClick = (tool: Tool) => {
    if (tool === 'image') {
      onImageClick();
      return;
    }
    setTool(tool);
  };

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white rounded-xl shadow-lg border border-gray-200 flex flex-col gap-1 p-1.5">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            onClick={() => handleClick(tool.id)}
            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors group relative ${
              isActive
                ? 'bg-blue-100 text-blue-600'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
            }`}
            title={`${tool.label} (${tool.shortcut})`}
          >
            <Icon className="w-5 h-5" />
            {/* Tooltip */}
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              {tool.label}
              <span className="ml-1 text-gray-400">{tool.shortcut}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
