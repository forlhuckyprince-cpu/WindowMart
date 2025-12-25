
import { AuthForm } from '@/components/auth/auth-form';

export default function SignupPage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4 premium-background">
       <div className="w-full max-w-md">
        <AuthForm key="signup-form" mode="signup" />
      </div>
    </div>
  );
}
