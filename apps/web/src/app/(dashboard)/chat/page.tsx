import { Suspense } from 'react';
import { ChatWorkspace } from '@/components/chat/chat-workspace';

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100vh-5.75rem)] rounded-2xl border border-white/10 bg-black/30" />}>
      <ChatWorkspace />
    </Suspense>
  );
}
