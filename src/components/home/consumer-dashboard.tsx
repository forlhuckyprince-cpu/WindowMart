
'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useLocation } from '@/hooks/use-location';
import { createClient } from '@/lib/supabase/client';
import { ShopWithPrice, ProductWithShop, Profile, Product } from '@/lib/types';
import { ShopListItem } from '@/components/shared/shop-list-item';
import { Loader2, Search, SlidersHorizontal, MapPin, Shirt, ShoppingCart, Smartphone, Store, LocateFixed, RefreshCw } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { User } from '@supabase/supabase-js';
import { Button } from '../ui/button';
import { toast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { ProductCard } from '../shared/product-card';
import { cn } from '@/lib/utils';
import Link from 'next/link';

function DashboardSkeleton() {
    return (
        <div className="p-4 space-y-6">
            <div className="space-y-2">
                <Skeleton className="h-8 w-40" />
                <Skeleton className="h-5 w-52" />
            </div>
            <Skeleton className="h-12 w-full rounded-full" />
            <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                 <div className="flex gap-4">
                    <Skeleton className="h-20 w-20 rounded-full" />
                    <Skeleton className="h-20 w-20 rounded-full" />
                    <Skeleton className="h-20 w-20 rounded-full" />
                </div>
            </div>
            <div className="space-y-4">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
            </div>
        </div>
    );
}

// Haversine formula to calculate distance
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
    return Infinity;
  }
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

const calculatePriceLevel = (avgPrice: number, globalMin: number, globalMax: number): 'Cheaper' | 'Average' | 'Expensive' => {
    if (avgPrice <= 0) return 'Average';
    const range = globalMax - globalMin;
    if (range === 0) return 'Average';
    const third = range / 3;
    if (avgPrice < globalMin + third) return 'Cheaper';
    if (avgPrice < globalMin + 2 * third) return 'Average';
    return 'Expensive';
}

const categoryIcons: { [key: string]: React.ElementType } = {
    'Groceries': ShoppingCart,
    'Electronics': Smartphone,
    'Apparel': Shirt,
    'Books': Store, // Example, add more as needed
    'Cafe': Store,
    'default': Store,
};


export function ConsumerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const { location, getLocation, loading: locationLoading } = useLocation();
  const [shops, setShops] = useState<(ShopWithPrice & {products: Product[]})[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [productResults, setProductResults] = useState<ProductWithShop[]>([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const supabase = createClient();

   useEffect(() => {
    const fetchUserAndProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);
        if (user) {
            const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
            setProfile(profileData);
            
            // Auto-fetch location if not available in profile
            if (!profileData?.default_latitude || !profileData?.default_longitude) {
                getLocation({
                    onSuccess: (pos) => toast({ title: 'Location updated', description: 'Using your current location.'})
                });
            }
        } else {
            // Non-logged-in users can still see shops, try to get location
            getLocation({
                onSuccess: (pos) => toast({ title: 'Location updated', description: 'Using your current location.'})
            });
        }
    }
    
    fetchUserAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
             supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => {
                setProfile(data);
             });
        } else {
            setProfile(null);
        }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Get current user's role if logged in
      let viewerRole: string | null = null;
      if (user) {
          const { data: userProfile, error: profileError } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', user.id)
              .single();
          if (profileError) {
              console.error('Error fetching user profile:', profileError);
          } else {
              viewerRole = userProfile?.role ?? null;
          }
      }

      // 2. Fetch all shops with their products
      const { data: allShops, error: shopsError } = await supabase
          .from('shops')
          .select('*, products(*)');

      if (shopsError) {
          console.error('Error fetching shops:', shopsError);
          setShops([]);
          setLoading(false);
          return;
      }
      if (!allShops) {
          setShops([]);
          setLoading(false);
          return;
      }

      // 3. Get unique owner IDs
      const ownerIds = [...new Set(allShops.map(shop => shop.owner_id))];

      // 4. Fetch roles for all owners
      const { data: owners, error: ownersError } = await supabase
          .from('profiles')
          .select('id, role')
          .in('id', ownerIds);

      if (ownersError) {
          console.error('Error fetching owner roles:', ownersError);
          setShops([]); // Or handle more gracefully
          setLoading(false);
          return;
      }

      // 5. Create a lookup map for owner roles
      const roleByOwnerId = new Map(owners.map(owner => [owner.id, owner.role]));

      // 6. Filter shops based on viewer's role (DISPLAY-ONLY FILTER)
      const visibleShops = (viewerRole === 'consumer' || viewerRole === null)
          ? allShops.filter(shop => roleByOwnerId.get(shop.owner_id) !== 'wholesaler')
          : allShops;

      // 7. Process and enrich the visible shops
      const allAvgPrices: number[] = visibleShops.map(s => {
          if (!s.products || s.products.length === 0) return 0;
          const total = s.products.reduce((acc: number, p: Product) => acc + p.price, 0);
          return total / s.products.length;
      }).filter((p: number) => p > 0);

      const minPrice = Math.min(...allAvgPrices);
      const maxPrice = Math.max(...allAvgPrices);

      const currentLat = profile?.default_latitude ?? location?.coords.latitude;
      const currentLng = profile?.default_longitude ?? location?.coords.longitude;

      const shopsWithDetails: (ShopWithPrice & { products: Product[] })[] = visibleShops.map(shop => {
          const avgPrice = (!shop.products || shop.products.length === 0) ? 0 : shop.products.reduce((acc: number, p: Product) => acc + p.price, 0) / shop.products.length;

          return {
              ...shop,
              distance: (currentLat && currentLng && shop.latitude && shop.longitude)
                  ? getDistance(currentLat, currentLng, shop.latitude, shop.longitude)
                  : Infinity,
              average_price: avgPrice,
              price_level: calculatePriceLevel(avgPrice, minPrice, maxPrice),
              is_open: true, // Placeholder
              shop_type: (roleByOwnerId.get(shop.owner_id) as 'retailer' | 'wholesaler' | null) || null,
              products: shop.products || [],
          };
      }).sort((a, b) => a.distance - b.distance);

      setShops(shopsWithDetails);

    } catch (err) {
        console.error('An unexpected error occurred in fetchData:', err);
    } finally {
        setLoading(false);
    }
}, [user, profile, location, supabase]);


  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleRefreshLocation = () => {
      getLocation({
          onSuccess: () => {
              fetchData(); // Refetch data with new location
              toast({ title: 'Location Updated', description: 'Distances have been recalculated.' });
          },
          onError: (err, tryAgain) => {
              toast({
                  variant: 'destructive',
                  title: 'Location Error',
                  description: `Could not get your location: ${err.message}`,
                  action: <Button onClick={() => tryAgain()}>Try Again</Button>
              });
          }
      });
  }

  const handleProductSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productSearchTerm.trim()) {
        setHasSearched(false);
        setProductResults([]);
        return;
    }
    setHasSearched(true);
    setIsSearchingProducts(true);
    const { data, error } = await supabase
        .from('products')
        .select('*, shops(*)')
        .textSearch('name', `'${productSearchTerm}'`, { type: 'websearch' });
    
    if (error) {
        console.error('Error searching products:', error);
        toast({ variant: 'destructive', title: 'Search Error', description: 'Could not perform product search.'});
        setProductResults([]);
    } else {
        setProductResults(data as ProductWithShop[]);
    }
    setIsSearchingProducts(false);
  };

  const filteredShops = useMemo(() => {
    let sorted = [...shops].sort((a, b) => a.distance - b.distance);
    if (selectedCategory === 'all') {
      return sorted;
    }
    return sorted.filter(shop => shop.category === selectedCategory);
  }, [shops, selectedCategory]);

  const displayedCategories = useMemo(() => {
    const allCats = shops.map((shop) => shop.category).filter(Boolean) as string[];
    return [...new Set(allCats)];
  }, [shops]);
  
  if (loading && !profile) {
      return <DashboardSkeleton />;
  }

  const locationText = profile?.default_latitude ? 'Default location set' : location ? 'Using current location' : 'Location unavailable';

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 bg-background/80 backdrop-blur-sm z-10">
        <div className="flex items-center justify-between p-4 h-16 border-b">
          <div className="w-10"></div>
          <h1 className="text-xl md:text-2xl font-headline font-bold text-foreground">
              <span className="w-fancy-letter">W</span>indow<span className="m-fancy-letter">M</span>art
          </h1>
          <Button asChild variant="ghost" size="icon" className="w-10">
              <Link href="/home/my-profile">
                  <SlidersHorizontal />
              </Link>
          </Button>
        </div>
        <div className="p-4 pt-0">
          <form onSubmit={handleProductSearch}>
              <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"/>
                  <Input 
                      placeholder="Search products or vendors..."
                      className="pl-12 bg-card rounded-full h-14 shadow-sm border-2 border-transparent focus-visible:border-primary focus-visible:ring-0"
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                  />
              </div>
          </form>
        </div>
      </header>

      <main className="space-y-8">
        {!hasSearched ? (
            <>
                <div className="px-4 mt-4">
                  <h2 className="text-2xl font-bold mb-4">Hello, {profile?.username || 'Guest'}!</h2>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <p className="flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-primary" />
                        {locationLoading ? 'Finding location...' : locationText}
                    </p>
                     <Button variant="outline" size="sm" onClick={handleRefreshLocation} disabled={locationLoading}>
                        {locationLoading ? <Loader2 className="animate-spin w-4 h-4" /> : <LocateFixed className="w-4 h-4" />}
                        <span className="ml-2 hidden sm:inline">Update</span>
                     </Button>
                  </div>
                </div>
                {/* Categories Section */}
                <section className="px-4">
                    <h2 className="text-lg font-bold mb-3">Categories</h2>
                    <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4">
                         <div className="flex flex-col items-center gap-2 flex-shrink-0" onClick={() => setSelectedCategory('all')}>
                            <button className={cn(
                                "h-20 w-20 rounded-2xl flex items-center justify-center transition-all duration-300",
                                selectedCategory === 'all' ? 'bg-primary text-primary-foreground shadow-lg scale-105' : 'bg-card text-foreground'
                            )}>
                                <Store className="h-8 w-8" />
                            </button>
                            <span className="text-xs font-medium text-muted-foreground">All</span>
                        </div>
                        {displayedCategories.map(cat => {
                            const Icon = categoryIcons[cat] || categoryIcons.default;
                            return (
                                <div key={cat} className="flex flex-col items-center gap-2 flex-shrink-0" onClick={() => setSelectedCategory(cat)}>
                                    <button className={cn(
                                        "h-20 w-20 rounded-2xl flex items-center justify-center transition-all duration-300",
                                        selectedCategory === cat ? 'bg-primary text-primary-foreground shadow-lg scale-105' : 'bg-card text-foreground'
                                    )}>
                                        <Icon className="h-8 w-8" />
                                    </button>
                                    <span className="text-xs font-medium text-muted-foreground">{cat}</span>
                                </div>
                            )
                        })}
                    </div>
                </section>
                
                {/* Nearby Vendors Section */}
                <section>
                    <div className="flex justify-between items-center px-4 mb-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold">Nearby Vendors</h2>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleRefreshLocation} disabled={locationLoading || loading}>
                                {(locationLoading || loading) ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                            </Button>
                        </div>
                        <Button asChild variant="link" className="text-primary">
                            <Link href="/home/shops-map">View Map</Link>
                        </Button>
                    </div>
                    {loading ? (
                         <div className="px-4 space-y-3">
                            <Skeleton className="h-24 w-full rounded-2xl" />
                            <Skeleton className="h-24 w-full rounded-2xl" />
                         </div>
                    ) : filteredShops.length > 0 ? (
                        <div className="px-4 space-y-3">
                            {filteredShops.slice(0, 5).map(shop => (
                                <ShopListItem key={shop.id} shop={shop} user={user} />
                            ))}
                        </div>
                    ) : (
                        <div className="px-4 text-center text-muted-foreground py-8">
                            <p>No shops found for this category.</p>
                        </div>
                    )}
                </section>
            </>
        ) : (
            <section>
                <div className="flex justify-between items-baseline px-4 mb-4">
                    <h2 className="text-xl font-bold">Found {productResults.length} result(s)</h2>
                     <Button variant="link" onClick={() => setHasSearched(false)}>Clear Search</Button>
                </div>
                 {isSearchingProducts ? (
                    <div className="grid grid-cols-2 gap-4 px-4">
                        <Skeleton className="h-48 w-full rounded-2xl" />
                        <Skeleton className="h-48 w-full rounded-2xl" />
                    </div>
                 ) : productResults.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4">
                        {productResults.map((product, index) => (
                        <div key={product.id} className="fade-in" style={{ animationDelay: `${index * 50}ms`}}>
                            <ProductCard product={product} />
                        </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg mt-16">
                        <h3 className="mt-4 text-xl font-semibold">No Products Found</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            We couldn't find any products matching "{productSearchTerm}".
                        </p>
                    </div>
                )}
            </section>
        )}
      </main>
    </div>
  );
}

    
