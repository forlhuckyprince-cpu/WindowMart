
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { MyProducts } from '@/components/dashboard/my-products';
import { notFound } from 'next/navigation';
import { ShopWithProducts } from '@/lib/types';


async function getShopData(userId: string) {
    const supabase = createClient();
    const { data: shop, error } = await supabase
        .from('shops')
        .select('*, products(*)')
        .eq('owner_id', userId)
        .single();
    
    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching shop:', error);
    }
    
    return shop as ShopWithProducts | null;
}


export default async function MyProductsPage() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login');
    }

    const shop = await getShopData(user.id);
    
    if (!shop) {
        // If they have no shop, they can't manage products.
        // Redirect them to create a shop first.
        return redirect('/dashboard/my-shop?notice=create-shop-first');
    }

    return <MyProducts shop={shop} />;
}
