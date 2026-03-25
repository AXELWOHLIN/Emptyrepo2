import { useState, useCallback } from 'react';
import { X, Sparkles, ImageIcon, Type, Loader2 } from 'lucide-react';
import { useCanvasStore } from '../../store/canvasStore';
import { STYLE_PRESETS } from '../../types/canvas';
import type { CanvasObject } from '../../types/canvas';
import { generateId } from '../../lib/utils';
import { useYjs } from '../../hooks/useYjs';

export function AIPanel() {
  const { aiPanelOpen, setAIPanelOpen, roomId, selectedObjectId, addToHistory, generationHistory } = useCanvasStore();
  const { objects, addObject, updateObject, getMaxZIndex } = useYjs(roomId);

  const [mode, setMode] = useState<'text-to-image' | 'image-to-image'>('text-to-image');
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('none');
  const [isGenerating, setIsGenerating] = useState(false);

  const selectedObject = objects.find((o) => o.id === selectedObjectId);
  const sourceImage = mode === 'image-to-image' && selectedObject?.src ? selectedObject : null;

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);

    const stylePreset = STYLE_PRESETS.find((s) => s.id === selectedStyle);
    const placeholderId = generateId();

    // Add loading placeholder to canvas
    const placeholder: CanvasObject = {
      id: placeholderId,
      type: 'ai-image',
      x: 200 + Math.random() * 200,
      y: 200 + Math.random() * 200,
      width: 300,
      height: 300,
      rotation: 0,
      locked: false,
      zIndex: getMaxZIndex() + 1,
      prompt: prompt.trim(),
      style: stylePreset?.label,
      loading: true,
    };
    addObject(placeholder);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim(),
          style: stylePreset?.prefix || '',
          sourceImageBase64: sourceImage?.src,
          width: 1024,
          height: 1024,
        }),
      });

      const data = await response.json();

      if (data.image) {
        updateObject(placeholderId, {
          src: data.image,
          loading: false,
        });
        addToHistory({ prompt: prompt.trim(), image: data.image });
      } else {
        // Remove placeholder on failure
        updateObject(placeholderId, { loading: false });
      }
    } catch (err) {
      console.error('Generation failed:', err);
      updateObject(placeholderId, { loading: false });
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, selectedStyle, mode, sourceImage, isGenerating, addObject, updateObject, getMaxZIndex, addToHistory]);

  if (!aiPanelOpen) return null;

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col shrink-0 z-50">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-500" />
          <span className="font-medium text-sm">AI Generate</span>
        </div>
        <button
          onClick={() => setAIPanelOpen(false)}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Mode toggle */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setMode('text-to-image')}
            className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-2 rounded-md transition-colors ${
              mode === 'text-to-image' ? 'bg-white shadow text-gray-900' : 'text-gray-500'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            Text to Image
          </button>
          <button
            onClick={() => setMode('image-to-image')}
            className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-2 rounded-md transition-colors ${
              mode === 'image-to-image' ? 'bg-white shadow text-gray-900' : 'text-gray-500'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Image to Image
          </button>
        </div>

        {/* Source image indicator */}
        {mode === 'image-to-image' && (
          <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
            {sourceImage ? (
              <div className="flex items-center gap-2">
                <img src={sourceImage.src} className="w-10 h-10 rounded object-cover" alt="" />
                <span>Source image selected</span>
              </div>
            ) : (
              <span>Select an image on canvas as source</span>
            )}
          </div>
        )}

        {/* Prompt */}
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to generate..."
            className="w-full h-24 text-sm border border-gray-200 rounded-lg p-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleGenerate();
              }
            }}
          />
        </div>

        {/* Style presets */}
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1.5 block">Style</label>
          <div className="flex flex-wrap gap-1.5">
            {STYLE_PRESETS.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedStyle(style.id)}
                className={`text-xs px-2.5 py-1.5 rounded-full transition-colors ${
                  selectedStyle === style.id
                    ? 'bg-purple-100 text-purple-700 ring-1 ring-purple-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={!prompt.trim() || isGenerating}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm font-medium py-2.5 rounded-lg hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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

        <p className="text-[10px] text-gray-400 text-center">
          Ctrl/Cmd + Enter to generate
        </p>

        {/* Generation history */}
        {generationHistory.length > 0 && (
          <div>
            <label className="text-xs font-medium text-gray-600 mb-1.5 block">Recent</label>
            <div className="grid grid-cols-3 gap-1.5">
              {generationHistory.map((item) => (
                <button
                  key={item.id}
                  className="aspect-square rounded-lg overflow-hidden hover:ring-2 hover:ring-blue-400 transition-all"
                  title={item.prompt}
                  onClick={() => {
                    // Re-add to canvas
                    const newImg: CanvasObject = {
                      id: generateId(),
                      type: 'ai-image',
                      x: 200 + Math.random() * 200,
                      y: 200 + Math.random() * 200,
                      width: 300,
                      height: 300,
                      rotation: 0,
                      locked: false,
                      zIndex: getMaxZIndex() + 1,
                      src: item.image,
                      prompt: item.prompt,
                    };
                    addObject(newImg);
                  }}
                >
                  <img src={item.image} alt={item.prompt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
