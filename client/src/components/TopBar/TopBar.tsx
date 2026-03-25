import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, Palette, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import PresenceAvatars from './PresenceAvatars';
import type { Awareness } from 'y-protocols/awareness';

interface Props {
  roomId: string;
  connected: boolean;
  awareness: Awareness | null;
}

export default function TopBar({ roomId, connected, awareness }: Props) {
  const [copied, setCopied] = useState(false);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success('Link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80">
          <Palette className="w-5 h-5 text-blue-600" />
          <span className="font-semibold text-gray-800">AI Canvas</span>
        </Link>
        <span className="text-gray-300">|</span>
        <span className="text-sm text-gray-500 font-mono">
          {roomId.slice(0, 8)}
        </span>
        <div className="flex items-center gap-1">
          {connected ? (
            <Wifi className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-500" />
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <PresenceAvatars awareness={awareness} />
        <button
          onClick={copyLink}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Share'}
        </button>
      </div>
    </div>
  );
}
