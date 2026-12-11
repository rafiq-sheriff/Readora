'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import {
  ArrowUpIcon,
  BookOpen,
  FileSearch,
  FileUp,
  Layers,
  Lightbulb,
  ListChecks,
  Paperclip,
  Sparkles,
} from 'lucide-react';

interface AutoResizeProps {
  minHeight: number;
  maxHeight?: number;
}

export function useAutoResizeTextarea({ minHeight, maxHeight }: AutoResizeProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }

      textarea.style.height = `${minHeight}px`;
      const newHeight = Math.max(
        minHeight,
        Math.min(textarea.scrollHeight, maxHeight ?? Infinity),
      );
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight],
  );

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = `${minHeight}px`;
    }
  }, [minHeight]);

  return { textareaRef, adjustHeight };
}

export interface RuixenMoonChatProps {
  title?: string;
  subtitle?: string;
  onSubmitMessage?: (message: string) => void;
  onAttachClick?: () => void;
  className?: string;
}

export const MOON_BACKDROP_IMAGE =
  'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=1920&q=80';

export default function RuixenMoonChat({
  title = 'Readora AI',
  subtitle = 'Ask anything across your uploaded PDFs — grounded answers with page citations.',
  onSubmitMessage,
  onAttachClick,
  className,
}: RuixenMoonChatProps) {
  const [message, setMessage] = useState('');
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 48,
    maxHeight: 150,
  });

  function handleSend() {
    const trimmed = message.trim();
    if (!trimmed) return;
    onSubmitMessage?.(trimmed);
    setMessage('');
    adjustHeight(true);
  }

  return (
    <div
      className={cn(
        'relative flex h-screen w-full flex-col items-center overflow-hidden bg-[#06060b] bg-cover bg-center px-4',
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(ellipse 75% 50% at 50% 18%, rgba(156, 67, 254, 0.22), transparent 70%), linear-gradient(to bottom, rgba(6, 6, 11, 0.55), rgba(6, 6, 11, 0.92)), url('${MOON_BACKDROP_IMAGE}')`,
      }}
    >
      {/* Centered AI Title */}
      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="font-display bg-gradient-to-b from-white via-white to-zinc-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent drop-shadow-sm">
            {title}
          </h1>
          <p className="mt-2 text-sm text-zinc-300">{subtitle}</p>
        </div>
      </div>

      {/* Input Box Section */}
      <div className="mb-[18vh] w-full max-w-3xl">
        <div className="relative rounded-2xl border border-white/15 bg-black/65 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-md">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              adjustHeight();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask anything about your documents..."
            className={cn(
              'min-h-[48px] w-full resize-none border-none bg-transparent px-4 py-3 text-sm text-white',
              'placeholder:text-zinc-400 focus-visible:ring-0 focus-visible:ring-offset-0',
            )}
            style={{ overflow: 'hidden' }}
          />

          {/* Footer Buttons */}
          <div className="flex items-center justify-between border-t border-white/10 p-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onAttachClick}
              aria-label="Attach document"
              className="text-zinc-200 hover:bg-white/10 hover:text-white"
            >
              <Paperclip className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              disabled={!message.trim()}
              onClick={handleSend}
              aria-label="Send message"
              className={cn(
                'flex items-center gap-1 rounded-xl px-3 py-2 transition-all',
                message.trim()
                  ? 'bg-gradient-to-br from-[#9c43fe] to-[#5424A8] text-white shadow-[0_0_20px_rgba(156,67,254,0.45)] hover:brightness-110'
                  : 'cursor-not-allowed bg-white/10 text-zinc-500',
              )}
            >
              <ArrowUpIcon className="h-4 w-4" />
              <span className="sr-only">Send</span>
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <QuickAction
            icon={<FileSearch className="h-4 w-4" />}
            label="Summarize PDF"
            onClick={() => setMessage('Provide a concise executive summary of my documents.')}
          />
          <QuickAction
            icon={<Lightbulb className="h-4 w-4" />}
            label="Key Insights"
            onClick={() => setMessage('What are the most important insights and takeaways?')}
          />
          <QuickAction
            icon={<ListChecks className="h-4 w-4" />}
            label="Action Checklist"
            onClick={() => setMessage('Create a step-by-step checklist from these documents.')}
          />
          <QuickAction
            icon={<BookOpen className="h-4 w-4" />}
            label="Policy Lookup"
            onClick={() => setMessage('What are the key rules and policies mentioned?')}
          />
          <QuickAction
            icon={<Layers className="h-4 w-4" />}
            label="Compare Details"
            onClick={() => setMessage('List and compare the main projects or sections.')}
          />
          <QuickAction
            icon={<Sparkles className="h-4 w-4" />}
            label="Ask Follow-up"
            onClick={() => setMessage('Tell me more about the first item.')}
          />
          <QuickAction
            icon={<FileUp className="h-4 w-4" />}
            label="Upload Docs"
            onClick={onAttachClick}
          />
        </div>
      </div>
    </div>
  );
}

interface QuickActionProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}

export function QuickAction({ icon, label, onClick }: QuickActionProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      className="flex items-center gap-2 rounded-full border-white/15 bg-black/55 px-3.5 py-1.5 text-zinc-300 backdrop-blur-sm transition-all hover:border-[#800E8B]/60 hover:bg-white/10 hover:text-white"
    >
      {icon}
      <span className="text-xs">{label}</span>
    </Button>
  );
}
