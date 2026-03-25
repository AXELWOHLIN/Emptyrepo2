import { useNavigate } from 'react-router-dom';
import { Palette, Plus, Users, Sparkles, StickyNote, ImagePlus } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();

  const createRoom = async () => {
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      const room = await res.json();
      navigate(`/canvas/${room.id}`);
    } catch {
      // Fallback: generate client-side ID
      const id = crypto.randomUUID();
      navigate(`/canvas/${id}`);
    }
  };

  return (
    <div className="h-full bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col items-center justify-center">
      <div className="text-center max-w-lg px-4">
        <div className="flex items-center justify-center gap-3 mb-6">
          <Palette className="w-10 h-10 text-blue-600" />
          <h1 className="text-4xl font-bold text-gray-900">AI Design Canvas</h1>
        </div>

        <p className="text-gray-500 mb-8 text-lg">
          Collaborative whiteboard with AI image generation for design studios.
        </p>

        <button
          onClick={createRoom}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 text-lg"
        >
          <Plus className="w-5 h-5" />
          New Canvas
        </button>

        <div className="mt-12 grid grid-cols-2 gap-4 text-left">
          {[
            { icon: Users, title: 'Real-time Collaboration', desc: 'See cursors and changes live' },
            { icon: StickyNote, title: 'Sticky Notes', desc: 'Organize ideas visually' },
            { icon: ImagePlus, title: 'Image Upload', desc: 'Drag, drop, and pin images' },
            { icon: Sparkles, title: 'AI Generation', desc: 'Text-to-image and variations' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3 p-3 rounded-lg bg-white/60 border border-gray-100">
              <Icon className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-gray-800">{title}</div>
                <div className="text-xs text-gray-500">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
