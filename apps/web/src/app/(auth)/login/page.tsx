import { Suspense } from 'react';
import { ReadoraLogo } from '@/components/layout/logo';
import { LoginForm } from '@/components/auth/login-form';
import { PageTransition } from '@/components/motion/primitives';

export default function LoginPage() {
  return (
    <div className="readora-ambient-bg flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <PageTransition className="flex w-full max-w-md flex-col items-center">
        <div className="mb-7 flex flex-col items-center">
          <ReadoraLogo href="/" />
        </div>
        <Suspense
          fallback={
            <div className="h-80 w-full max-w-md rounded-2xl border border-white/10 bg-[#09090f]/80" />
          }
        >
          <LoginForm />
        </Suspense>
      </PageTransition>
    </div>
  );
}
