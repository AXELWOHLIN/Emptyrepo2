import { useState } from 'react';
import { Copy, Check, Users, Wifi, WifiOff } from 'lucide-react';
import { useCanvasStore } from '../../store/canvasStore';
import { useYjs } from '../../hooks/useYjs';

export function TopBar() {
  const { roomId, userName, setUserName } = useCanvasStore();
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);

  const shareUrl = `${window.location.origin}/canvas/${roomId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-4 shrink-0 z-50">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
          <span className="text-white text-xs font-bold">AI</span>
        </div>
        <span className="font-semibold text-gray-800 text-sm hidden sm:inline">Design Canvas</span>
      </div>

      {/* Separator */}
      <div className="w-px h-6 bg-gray-200" />

      {/* Room ID */}
      <span className="text-xs text-gray-500 font-mono">{roomId}</span>

      {/* Spacer */}
      <div className="flex-1" />

      {/* User name */}
      {editingName ? (
        <input
          type="text"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          onBlur={() => setEditingName(false)}
          onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
          className="text-sm border rounded px-2 py-0.5 w-32"
          autoFocus
        />
      ) : (
        <button
          onClick={() => setEditingName(true)}
          className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
        >
          <Users className="w-4 h-4" />
          {userName}
        </button>
      )}

      {/* Share link */}
      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm px-3 py-1.5 rounded-lg transition-colors"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copied ? 'Copied!' : 'Share'}
      </button>
    </div>
  );
}
