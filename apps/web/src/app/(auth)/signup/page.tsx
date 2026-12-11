import { CheckCircle2 } from 'lucide-react';
import { ReadoraLogo } from '@/components/layout/logo';
import { SignupForm } from '@/components/auth/signup-form';
import { PageTransition } from '@/components/motion/primitives';
import Orb from '@/components/ui/orb';

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-black text-white lg:grid lg:grid-cols-2">
      {/* Left Form Column */}
      <div className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-16">
        <PageTransition className="mx-auto w-full max-w-md space-y-6">
          <ReadoraLogo href="/" />
          <SignupForm />
        </PageTransition>
      </div>

      {/* Right Ambient Showcase Column */}
      <div className="readora-ambient-bg hidden flex-col items-center justify-center border-l border-white/10 p-12 lg:flex">
        <PageTransition className="max-w-sm space-y-6 text-center">
          <div className="mx-auto h-32 w-32" aria-hidden="true">
            <Orb
              colors={['#9c43fe', '#4cc2e9', '#101499']}
              hoverIntensity={1}
              trail={2.6}
              rotateOnHover
              followCursor
              hue={0}
              size={1}
              glow={1}
              bleed={1}
              wobble={1}
              highlight={1.6}
              tiltX={0}
              tiltY={0}
              speed={1.4}
              backgroundColor="#000000"
              forceHoverState={false}
              clickPulse
              intro
            />
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-white">
            Answers you can verify
          </h2>
          <ul className="space-y-3 text-left text-sm text-zinc-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Page-level citations on every answer</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Private, encrypted document storage</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Version-isolated RAG retrieval per user</span>
            </li>
          </ul>
        </PageTransition>
      </div>
    </div>
  );
}
