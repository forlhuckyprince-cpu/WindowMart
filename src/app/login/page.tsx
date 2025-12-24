import { AuthForm } from '@/components/auth/auth-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle } from 'lucide-react';

export default function LoginPage({ searchParams }: { searchParams: { message?: string } }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {searchParams.message && (
            <Alert variant="default" className="border-green-500 bg-green-50 text-green-800">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Success!</AlertTitle>
                <AlertDescription>{searchParams.message}</AlertDescription>
            </Alert>
        )}
        <AuthForm key="login-form" mode="login" />
      </div>
    </div>
  );
}
