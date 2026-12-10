import { ReadoraLogo } from '@/components/layout/logo';
import { SignupForm } from '@/components/auth/signup-form';

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-8">
        <ReadoraLogo href="/" />
      </div>
      <SignupForm />
    </div>
  );
}
