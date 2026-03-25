import { useState } from 'react';
import { X, Sparkles, ImageIcon, Type, Loader2 } from 'lucide-react';
import { STYLE_PRESETS } from '@ai-canvas/shared';
import { useCanvasStore } from '../../store/canvasStore';

interface Props {
  onGenerate: (prompt: string, style?: string, mode?: 'text-to-image' | 'image-to-image') => void;
  onAddHistoryImage: (imageBase64: string) => void;
}

export default function AIPanel({ onGenerate, onAddHistoryImage }: Props) {
  const {
    aiPanelOpen, toggleAIPanel,
    isGenerating, generationHistory,
    sourceImageId, setSourceImageId,
  } = useCanvasStore();

  const [mode, setMode] = useState<'text-to-image' | 'image-to-image'>('text-to-image');
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');

  if (!aiPanelOpen) return null;

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    onGenerate(prompt.trim(), selectedStyle || undefined, mode);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleGenerate();
    }
  };

  return (
    <div className="w-72 bg-white border-l border-gray-200 flex flex-col shrink-0 h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-500" />
          <span className="font-medium text-sm">AI Generate</span>
        </div>
        <button onClick={toggleAIPanel} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {/* Mode toggle */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          <button
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors ${
              mode === 'text-to-image'
                ? 'bg-purple-50 text-purple-600'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
            onClick={() => setMode('text-to-image')}
          >
            <Type className="w-3.5 h-3.5" />
            Text to Image
          </button>
          <button
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors ${
              mode === 'image-to-image'
                ? 'bg-purple-50 text-purple-600'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
            onClick={() => setMode('image-to-image')}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Image to Image
          </button>
        </div>

        {/* Source image indicator */}
        {mode === 'image-to-image' && (
          <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
            {sourceImageId ? (
              <span className="text-green-600">Source image selected. Click another image to change.</span>
            ) : (
              <span>Click an image on the canvas to use as source.</span>
            )}
          </div>
        )}

        {/* Prompt */}
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Prompt</label>
          <textarea
            className="w-full h-24 px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            placeholder="Describe the image you want to generate..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        {/* Style presets */}
        <div>
          <label className="text-xs font-medium text-gray-600 mb-2 block">Style</label>
          <div className="flex flex-wrap gap-1.5">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                  selectedStyle === preset.prefix
                    ? 'bg-purple-100 border-purple-300 text-purple-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
                onClick={() =>
                  setSelectedStyle(selectedStyle === preset.prefix ? '' : preset.prefix)
                }
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={!prompt.trim() || isGenerating}
          className="w-full py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate
            </>
          )}
        </button>

        {/* History */}
        {generationHistory.length > 0 && (
          <div>
            <label className="text-xs font-medium text-gray-600 mb-2 block">History</label>
            <div className="grid grid-cols-2 gap-2">
              {generationHistory.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onAddHistoryImage(item.imageBase64)}
                  className="aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-purple-300 transition-colors group relative"
                >
                  <img
                    src={`data:image/png;base64,${item.imageBase64}`}
                    alt={item.prompt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-end">
                    <span className="text-white text-[10px] px-1 py-0.5 opacity-0 group-hover:opacity-100 truncate w-full bg-black/50">
                      {item.prompt}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
