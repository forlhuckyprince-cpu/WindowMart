
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import Link from "next/link";
import { Building, Package, PlusCircle } from "lucide-react";
import { User } from "@supabase/supabase-js";

async function getShopData(userId: string) {
    const supabase = createClient();
    const { data: shop, error } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', userId)
        .single();
    
    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching shop:', error);
    }
    
    return shop;
}

export async function WholesalerDashboard({ user }: { user: User }) {
    const shop = await getShopData(user.id);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Wholesaler Dashboard</h1>
                <p className="text-muted-foreground">Manage your wholesale shop and bulk product listings.</p>
            </div>
            
            {shop ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           <Building className="h-6 w-6 text-primary"/>
                           {shop.shop_name}
                        </CardTitle>
                        <CardDescription>{shop.description || 'No description provided.'}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col sm:flex-row gap-4">
                        <Button asChild>
                            <Link href="/dashboard/my-shop">
                                <Building className="mr-2 h-4 w-4" />
                                Manage Shop Details
                            </Link>
                        </Button>
                        <Button asChild variant="secondary">
                           <Link href="/dashboard/my-products">
                                <Package className="mr-2 h-4 w-4" />
                                Manage Products
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Card className="flex flex-col items-center justify-center p-8 text-center border-2 border-dashed">
                    <CardHeader>
                        <CardTitle>Welcome, Wholesaler!</CardTitle>
                        <CardDescription>You haven't set up your shop yet. Create it now to start listing your products.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild size="lg">
                            <Link href="/dashboard/my-shop">
                                <PlusCircle className="mr-2 h-5 w-5" />
                                Create Your Shop
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
