
import { createClient } from '@/lib/supabase/server';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AllShopsMap } from '@/components/home/all-shops-map';
import { ShopWithPrice, Product } from '@/lib/types';
import { User } from '@supabase/supabase-js';

async function getAllShops(user: User | null): Promise<ShopWithPrice[]> {
  const supabase = createClient();

  // 1. Get viewer role
  let viewerRole: string | null = null;
  if (user) {
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
    if (profileError) {
        console.error('Error fetching profile:', profileError);
    } else {
        viewerRole = profile?.role ?? null;
    }
  }

  // 2. Fetch all shops with their products
  const { data: shops, error: shopsError } = await supabase
    .from('shops')
    .select('*, products(*)');

  if (shopsError) {
    console.error('Error fetching all shops:', shopsError);
    return [];
  }
  if (!shops) {
    return [];
  }

  // 3. Get owner IDs
  const ownerIds = Array.from(new Set(shops.map(shop => shop.owner_id)));

  if (ownerIds.length === 0) {
      // Cast to the correct return type
      return shops.map(s => ({
          ...s,
          products: s.products || [],
          distance: Infinity,
          average_price: 0,
          price_level: 'Average',
          is_open: true,
          shop_type: null
      }));
  }

  // 4. Fetch owners' roles
  const { data: owners, error: ownersError } = await supabase
    .from('profiles')
    .select('id, role')
    .in('id', ownerIds);

  if (ownersError) {
    console.error('Error fetching owner roles:', ownersError);
    // Return shops without filtering if owner roles can't be fetched
    return shops.map(s => ({
        ...s,
        products: s.products || [],
        distance: Infinity,
        average_price: 0,
        price_level: 'Average',
        is_open: true,
        shop_type: null
    }));
  }

  const roleByOwnerId = new Map(owners.map(o => [o.id, o.role]));

  // 5. Apply display-only filter
  let visibleShopsData = shops;
  if (viewerRole === 'consumer' || viewerRole === null) {
    visibleShopsData = shops.filter(shop => roleByOwnerId.get(shop.owner_id) !== 'wholesaler');
  }

  // 6. Map to final type
  return visibleShopsData.map(s => ({
      ...s,
      products: s.products || [],
      distance: Infinity, // Distance isn't calculated on this page
      average_price: 0,
      price_level: 'Average',
      is_open: true, // Placeholder
      shop_type: (roleByOwnerId.get(s.owner_id) as 'retailer' | 'wholesaler' | null) || null,
  }));
}


export default async function AllShopsMapPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const shops = await getAllShops(user);
  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

  if (!apiKey || apiKey === "YOUR_MAPTILER_API_KEY") {
     return (
       <div className="container mx-auto py-8">
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Configuration Error</AlertTitle>
            <AlertDescription>
                The MapTiler API key is missing. Please add it to your environment variables to enable map functionality.
            </AlertDescription>
        </Alert>
       </div>
    );
  }

  return <AllShopsMap apiKey={apiKey} shops={shops} />;
}
