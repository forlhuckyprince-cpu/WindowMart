
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import { Profile } from '@/lib/types';
import { MyProfileForm } from '@/components/home/my-profile-form';

async function getProfileData(userId: string): Promise<Profile | null> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

    if (error) {
        console.error('Error fetching profile data:', error);
    }

    return data;
}

export default async function EditMyProfilePage() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login?next=/home/my-profile/edit');
    }

    const profile = await getProfileData(user.id);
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
    
    if (!profile) {
        // This case should be rare, as a profile is created on signup.
        // But if it happens, we can guide the user.
        return redirect('/signup/complete-profile');
    }

    return (
        <div className="container mx-auto py-8">
            <h1 className="text-2xl font-bold mb-4">Edit Profile</h1>
            <MyProfileForm profile={profile} apiKey={apiKey} />
        </div>
    );
}
