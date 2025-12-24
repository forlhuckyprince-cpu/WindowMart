
import { AuthForm } from '@/components/auth/auth-form';

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
       <div className="w-full max-w-md">
        <AuthForm key="signup-form" mode="signup" />
      </div>
    </div>
  );
}
