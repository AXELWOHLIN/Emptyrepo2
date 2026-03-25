import { useEffect, useState } from 'react';
import type { Awareness } from 'y-protocols/awareness';

interface UserInfo {
  clientId: number;
  name: string;
  color: string;
}

interface Props {
  awareness: Awareness | null;
}

export default function PresenceAvatars({ awareness }: Props) {
  const [users, setUsers] = useState<UserInfo[]>([]);

  useEffect(() => {
    if (!awareness) return;

    const update = () => {
      const states = awareness.getStates();
      const result: UserInfo[] = [];
      states.forEach((state, clientId) => {
        if (state.user) {
          result.push({
            clientId,
            name: state.user.name || 'Anonymous',
            color: state.user.color || '#666',
          });
        }
      });
      setUsers(result);
    };

    update();
    awareness.on('change', update);
    return () => {
      awareness.off('change', update);
    };
  }, [awareness]);

  return (
    <div className="flex items-center gap-1">
      {users.map((user) => (
        <div
          key={user.clientId}
          className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
          style={{ backgroundColor: user.color }}
          title={user.name}
        >
          {user.name.charAt(0).toUpperCase()}
        </div>
      ))}
    </div>
  );
}
