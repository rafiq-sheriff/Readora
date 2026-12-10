import { Suspense } from 'react';
import { ReadoraLogo } from '@/components/layout/logo';
import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-8">
        <ReadoraLogo href="/" />
      </div>
      <Suspense fallback={<div className="h-80 w-full max-w-md rounded-xl border border-slate-200 bg-white" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
