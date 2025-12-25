
import { CompleteProfileForm } from '@/components/auth/complete-profile-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';

export default function CompleteProfilePage() {
  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

  if (!apiKey || apiKey === "YOUR_MAPTILER_API_KEY") {
    return (
       <div className="container mx-auto py-8">
            <Alert variant="destructive">
                <Terminal className="h-4 w-4" />
                <AlertTitle>Configuration Error</AlertTitle>
                <AlertDescription>
                    The MapTiler API key is missing. Please add it to your environment variables to enable map functionality for your profile.
                </AlertDescription>
            </Alert>
       </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-4 premium-background">
       <div className="w-full max-w-lg">
        <CompleteProfileForm />
      </div>
    </div>
  );
}
