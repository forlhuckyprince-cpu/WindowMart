
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { MyShopForm } from '@/components/dashboard/my-shop-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Package } from 'lucide-react';
import { Shop, ShopWithProducts } from '@/lib/types';
import { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

async function getShopData(userId: string): Promise<ShopWithProducts | null> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('shops')
        .select('*, products(*)')
        .eq('owner_id', userId)
        .single();

    if (error && error.code !== 'PGRST116') { // Ignore "no rows found"
        console.error('Error fetching shop data:', error);
    }

    return data as ShopWithProducts | null;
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

            {shop && (
                <div className="flex justify-end mb-4">
                    <Button asChild>
                        <Link href="/dashboard/my-products">
                            <Package className="mr-2 h-4 w-4"/>
                            Manage Products ({shop?.products?.length ?? 0})
                        </Link>
                    </Button>
                </div>
            )}

            <MyShopForm shop={shop} apiKey={apiKey} />
        </div>
    );
}
