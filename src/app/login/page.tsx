
import { AuthForm } from '@/components/auth/auth-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle } from 'lucide-react';
import { Suspense } from 'react';

function Message({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <Alert variant="default" className="mb-4 border-green-500 bg-green-50 text-green-800">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertTitle>Success!</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
        </Alert>
    );
}

export default function LoginPage({ searchParams }: { searchParams: { message?: string, error?: string } }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-start pt-16 md:pt-24 p-4 premium-background">
      <div className="w-full max-w-md space-y-4">
        <Suspense fallback={null}>
            <Message message={searchParams.message} />
        </Suspense>
        <AuthForm key="login-form" mode="login" error={searchParams.error} />
      </div>
    </div>
  );
}
