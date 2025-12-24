import { CompleteProfileForm } from '@/components/auth/complete-profile-form';

export default function CompleteProfilePage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
       <div className="w-full max-w-md">
        <CompleteProfileForm />
      </div>
    </div>
  );
}
