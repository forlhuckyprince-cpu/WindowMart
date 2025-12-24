import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { MyShopForm } from '@/components/dashboard/my-shop-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import { Shop } from '@/lib/types';
import { Suspense } from 'react';

async function getShopData(userId: string): Promise<Shop | null> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', userId)
        .single();

    if (error && error.code !== 'PGRST116') { // Ignore "no rows found"
        console.error('Error fetching shop data:', error);
    }

    return data;
}

function Notice({ notice }: { notice: string | undefined }) {
     if (notice === 'create-shop-first') {
        return (
            <Alert className="mb-4">
                <Terminal className="h-4 w-4" />
                <AlertTitle>One more step!</AlertTitle>
                <AlertDescription>
                    Please create your shop before you can add products.
                </AlertDescription>
            </Alert>
        )
    }
    return null;
}

export default async function MyShopPage({ searchParams }: { searchParams: { notice?: string }}) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login');
    }
    
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();

    if (profile?.role === 'consumer') {
        return redirect('/dashboard');
    }

    const shop = await getShopData(user.id);
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey || apiKey === "YOUR_GOOGLE_MAPS_API_KEY") {
        return (
           <div className="container mx-auto py-8">
                <Alert variant="destructive">
                    <Terminal className="h-4 w-4" />
                    <AlertTitle>Configuration Error</AlertTitle>
                    <AlertDescription>
                        The Google Maps API key is missing. Please add it to your environment variables to enable map functionality for your shop.
                    </AlertDescription>
                </Alert>
           </div>
        );
    }

    return (
        <div className="container mx-auto py-8">
            <Suspense fallback={null}>
                <Notice notice={searchParams.notice} />
            </Suspense>
            <MyShopForm shop={shop} apiKey={apiKey} />
        </div>
    );
}
