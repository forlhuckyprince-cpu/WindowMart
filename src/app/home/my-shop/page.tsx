
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { MyShopForm } from '@/components/home/my-shop-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Package, Star } from 'lucide-react';
import { Shop, ShopWithDetails } from '@/lib/types';
import { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

async function getShopData(userId: string): Promise<ShopWithDetails | null> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('shops')
        .select('*, products(*), reviews(*), profiles!owner_id(*)')
        .eq('owner_id', userId)
        .single();

    if (error && error.code !== 'PGRST116') { // Ignore "no rows found"
        console.error('Error fetching shop data:', error);
    }
    
    if (!data) return null;

    // Supabase types can be tricky with relations. We manually cast here.
    const shop: any = data;

    return {
        ...shop,
        products: shop.products || [],
        reviews: shop.reviews || [],
        profiles: shop.profiles || null,
        favorites: [], // Not needed for this view
    };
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

function ShopStats({ shop }: { shop: ShopWithDetails }) {
    const averageRating = shop.reviews.length > 0
        ? shop.reviews.reduce((acc, review) => acc + review.rating, 0) / shop.reviews.length
        : 0;

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{shop.products.length}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                    <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold flex items-center gap-1">
                        {averageRating.toFixed(1)}
                        <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                        from {shop.reviews.length} review(s)
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}

export default async function MyShopPage({ searchParams }: { searchParams: { notice?: string }}) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login');
    }
    
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();

    if (profile?.role === 'consumer') {
        return redirect('/home');
    }

    const shop = await getShopData(user.id);
    const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

    if (!apiKey || apiKey === "YOUR_MAPTILER_API_KEY") {
        return (
           <div className="container mx-auto py-8">
                <Alert variant="destructive">
                    <Terminal className="h-4 w-4" />
                    <AlertTitle>Configuration Error</AlertTitle>
                    <AlertDescription>
                        The MapTiler API key is missing. Please add it to your environment variables to enable map functionality for your shop.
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
                <>
                    <ShopStats shop={shop} />
                    <div className="flex justify-end mb-4">
                        <Button asChild>
                            <Link href="/home/my-products">
                                <Package className="mr-2 h-4 w-4"/>
                                Manage Products ({shop?.products?.length ?? 0})
                            </Link>
                        </Button>
                    </div>
                </>
            )}

            <MyShopForm shop={shop} apiKey={apiKey} />
        </div>
    );
}
