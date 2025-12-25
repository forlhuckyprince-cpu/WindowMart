import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ShopCard } from '@/components/shared/shop-card';
import { Heart } from 'lucide-react';
import { Shop } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

async function getFavoriteShops(userId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('favorites')
    .select('shops(*, favorites(user_id))')
    .eq('user_id', userId);
    
  if (error) {
    console.error('Error fetching favorites:', error);
    return [];
  }
  
  // The result is an array of { shops: Shop } objects
  return data.map(fav => fav.shops).filter(Boolean) as (Shop & { favorites: { user_id: string }[] })[];
}

export default async function FavoritesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/login?next=/home/favorites');
  }

  const favoriteShops = await getFavoriteShops(user.id);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" />
            My Favorite Shops
        </h1>
        <p className="text-muted-foreground">Your curated list of shops you love.</p>
      </div>

      {favoriteShops.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favoriteShops.map(shop => (
            <ShopCard 
                key={shop.id} 
                shop={{...shop, distance: Infinity}} // distance not calculated here
                showDistance={false} 
                user={user} 
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm mt-16">
            <Heart className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="mt-4 text-xl font-semibold">No Favorites Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                Click the heart icon on a shop to add it to your favorites.
            </p>
            <Button asChild className="mt-4">
                <Link href="/home">Discover Shops</Link>
            </Button>
        </div>
      )}
    </div>
  );
}
