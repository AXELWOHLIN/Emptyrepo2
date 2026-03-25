import { useEffect } from 'react';
import { Canvas } from './components/Canvas/Canvas';
import { TopBar } from './components/TopBar/TopBar';
import { Toolbar } from './components/Toolbar/Toolbar';
import { AIPanel } from './components/AIPanel/AIPanel';
import { useCanvasStore } from './store/canvasStore';
import { generateRoomId, getRandomName } from './lib/utils';
import { Toaster } from 'sonner';

function App() {
  const { roomId, setRoomId, setUserName } = useCanvasStore();

  useEffect(() => {
    // Extract room ID from URL or generate a new one
    const path = window.location.pathname;
    const match = path.match(/\/canvas\/([a-z0-9]+)/);

    if (match) {
      setRoomId(match[1]);
    } else {
      const newRoomId = generateRoomId();
      setRoomId(newRoomId);
      window.history.replaceState(null, '', `/canvas/${newRoomId}`);
    }

    // Set random user name
    setUserName(getRandomName());
  }, [setRoomId, setUserName]);

  if (!roomId) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-lg font-bold">AI</span>
          </div>
          <p className="text-gray-500">Loading canvas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <TopBar />
      <div className="flex flex-1 relative overflow-hidden">
        <Canvas />
        <Toolbar />
        <AIPanel />
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}

export default App;
