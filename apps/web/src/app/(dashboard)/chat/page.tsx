import { Suspense } from 'react';
import { ChatWorkspace } from '@/components/chat/chat-workspace';

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100vh-8rem)] rounded-xl border border-slate-200 bg-white" />}>
      <ChatWorkspace />
    </Suspense>
  );
}
