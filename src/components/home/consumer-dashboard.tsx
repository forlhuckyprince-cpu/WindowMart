
'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useLocation } from '@/hooks/use-location';
import { createClient } from '@/lib/supabase/client';
import { Shop, ProductWithShop, Profile } from '@/lib/types';
import { ShopCard } from '@/components/shared/shop-card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Map as MapIcon, Search } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { User } from '@supabase/supabase-js';
import { Button } from '../ui/button';
import { toast } from '@/hooks/use-toast';
import { Label } from "@/components/ui/label";
import { ProductCard } from '@/components/shared/product-card';
import Link from 'next/link';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

function ListSkeleton() {
    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-1/4" />
                </div>
            ))}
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

export function ConsumerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const { getLocation, loading: locationLoading } = useLocation();
  const [shops, setShops] = useState<(Shop & { distance: number })[]>([]);
  const [products, setProducts] = useState<ProductWithShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [hasLocation, setHasLocation] = useState(false);
  const [searchType, setSearchType] = useState<'shops' | 'products'>('shops');
  const supabase = createClient();

  useEffect(() => {
    const fetchUserAndProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);
        if (user) {
            const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
            setProfile(profileData);
        }
        // This component now assumes a user is always logged in,
        // so no need to check for auth, just fetch profile.
    }
    
    fetchUserAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
             supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => setProfile(data));
        } else {
            setProfile(null);
        }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchData = useCallback(async () => {
      if (!profile) return; // Don't fetch if profile isn't loaded yet
      setLoading(true);
      
      const userRole = profile.role;
      const canSeeWholesale = userRole === 'retailer' || userRole === 'wholesaler';
      
      if (searchType === 'shops') {
        let query = supabase.from('shops').select('*, favorites(user_id), profiles!owner_id(role)');

        if (!canSeeWholesale) {
            query = query.eq('profiles.role', 'retailer');
        }

        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching shops:', error);
          setShops([]);
        } else if (data) {
          const visibleShops = data.map(s => ({...s, profiles: Array.isArray(s.profiles) ? s.profiles[0] : s.profiles})) as unknown as (Shop & { favorites: { user_id: string }[], profiles: { role: string } })[];
          const shopsWithoutDistance = visibleShops.map(shop => ({...shop, distance: Infinity})).sort((a, b) => a.created_at < b.created_at ? 1 : -1);
          setShops(shopsWithoutDistance);
        } else {
          setShops([]);
        }
      } else { // products
        let query = supabase.from('products').select('*, shops!inner(*, profiles!owner_id(role))');

        if (!canSeeWholesale) {
            query = query.eq('shops.profiles.role', 'retailer');
        }

        const { data, error } = await query;

        if (error) {
          console.error('Error fetching products:', error);
          setProducts([]);
        } else if (data) {
          setProducts(data as unknown as ProductWithShop[]);
        } else {
          setProducts([]);
        }
      }

      setLoading(false);
  }, [searchType, profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const sortShopsByDistance = useCallback(() => {
    if (!user) { // Should not happen, but for safety
        toast({
            variant: 'destructive',
            title: 'Login Required',
            description: 'Please log in to sort shops by distance.',
        });
        return;
    }
    getLocation({
        onSuccess: (position) => {
            setShops(currentShops => {
                const shopsWithDistance = currentShops.map(shop => ({
                    ...shop,
                    distance: getDistance(position.coords.latitude, position.coords.longitude, shop.latitude!, shop.longitude!)
                }));
                return shopsWithDistance.sort((a, b) => a.distance - b.distance);
            });
            setHasLocation(true);
            toast({
                title: 'Location Found',
                description: 'Shops have been sorted by distance.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Location Error',
                description: `Could not get your location: ${error.message}`,
            });
        }
    })
  }, [user, getLocation]);

  const categories = useMemo(() => {
    const allItems = searchType === 'shops' ? shops : products.map(p => p.shops).filter(Boolean);
    const cats = new Set(allItems.map((item) => item?.category).filter(Boolean));
    return ['all', ...Array.from(cats)] as string[];
  }, [shops, products, searchType]);
  
  const filteredShops = useMemo(() => {
    return shops.filter(shop => {
        const matchesSearch = shop.shop_name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || shop.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });
  }, [shops, searchTerm, selectedCategory]);

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || product.shops?.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);
  
  if (!profile) {
      return <ListSkeleton />; // Show skeleton while profile is loading
  }

  return (
    <div className="container mx-auto py-8">
        <div className="bg-primary/10 p-4 rounded-lg mb-8 flex flex-col md:flex-row items-center gap-4">
            <div className="relative flex-grow w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/80" />
                <Input 
                    placeholder={`Search for ${searchType}...`} 
                    className="pl-10 bg-background rounded-full placeholder:text-center w-full" 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex-shrink-0">
                <RadioGroup 
                    defaultValue="shops" 
                    className="flex items-center space-x-1 bg-primary/20 p-1 rounded-full"
                    onValueChange={(value: 'shops' | 'products') => setSearchType(value)}
                    value={searchType}
                >
                    <RadioGroupItem value="shops" id="shops" className="sr-only" />
                    <Label 
                        htmlFor="shops" 
                        className="px-4 py-1.5 text-sm rounded-full cursor-pointer data-[state=checked]:bg-background data-[state=checked]:shadow-sm data-[state=checked]:font-semibold data-[state=checked]:text-foreground"
                        data-state={searchType === 'shops' ? 'checked' : 'unchecked'}
                    >
                        Shops
                    </Label>
                    
                    <RadioGroupItem value="products" id="products" className="sr-only" />
                    <Label 
                        htmlFor="products" 
                        className="px-4 py-1.5 text-sm rounded-full cursor-pointer data-[state=checked]:bg-background data-[state=checked]:shadow-sm data-[state=checked]:font-semibold data-[state=checked]:text-foreground"
                        data-state={searchType === 'products' ? 'checked' : 'unchecked'}
                    >
                        Products
                    </Label>
                </RadioGroup>
            </div>
        </div>
      <div className="mb-8 flex flex-wrap items-center gap-4">
          <Select onValueChange={setSelectedCategory} defaultValue="all">
              <SelectTrigger className="w-full flex-1 sm:w-auto sm:flex-grow-0 shrink">
                  <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                  {categories.map(category => (
                      <SelectItem key={category} value={category} className="capitalize">
                          {category}
                      </SelectItem>
                  ))}
              </SelectContent>
          </Select>
          {searchType === 'shops' && (
              <Button onClick={sortShopsByDistance} disabled={locationLoading || !user} variant="outline" className="w-auto flex-grow sm:flex-grow-0">
                  {locationLoading && <Loader2 className="animate-spin" />}
                  Sort by Distance
              </Button>
          )}
          <Button asChild variant="outline" className="w-auto flex-grow sm:flex-grow-0">
              <Link href="/home/shops-map">
                  <MapIcon className="mr-2 h-4 w-4"/>
                  Map
              </Link>
          </Button>
      </div>
      
      {loading ? (
        <ListSkeleton />
      ) : searchType === 'shops' ? (
         filteredShops.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredShops.map((shop) => (
                <ShopCard key={shop.id} shop={{...shop, distance: shop.distance}} showDistance={hasLocation && isFinite(shop.distance)} user={user} />
            ))}
            </div>
        ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm mt-16">
                <h3 className="mt-4 text-xl font-semibold">No Shops Found</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    We couldn't find any shops matching your criteria.
                </p>
            </div>
        )
      ) : ( // Products view
         filteredProducts.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map(product => <ProductCard key={product.id} product={product} />)}
            </div>
         ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm mt-16">
                <h3 className="mt-4 text-xl font-semibold">No Products Found</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    We couldn't find any products matching your criteria.
                </p>
            </div>
         )
      )}
    </div>
  );
}

    