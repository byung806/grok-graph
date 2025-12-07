'use client';

import { useState } from 'react';
import UserGraph3D from '@/components/UserGraph3D';

export default function Home() {
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>();

  return (
    <div className="w-screen h-screen overflow-hidden">
      <UserGraph3D
        selectedUserId={selectedUserId}
        onUserSelect={setSelectedUserId}
      />
    </div>
  );
}
