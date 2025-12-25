
'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useLocation } from '@/hooks/use-location';
import { createClient } from '@/lib/supabase/client';
import { ShopWithPrice, ProductWithShop, Profile, Product } from '@/lib/types';
import { ShopCard } from '@/components/shared/shop-card';
import { Loader2, SlidersHorizontal, ArrowDownUp, DollarSign, Search, X } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { User } from '@supabase/supabase-js';
import { Button } from '../ui/button';
import { toast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '../ui/input';
import { ProductCard } from '../shared/product-card';

function ShopListSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-4 px-4 sm:px-0">
            {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 bg-card rounded-2xl shadow-sm">
                    <Skeleton className="h-20 w-20 rounded-xl" />
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/4" />
                    </div>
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

const calculatePriceLevel = (avgPrice: number, globalMin: number, globalMax: number): 'Cheaper' | 'Average' | 'Expensive' => {
    if (avgPrice <= 0) return 'Average';
    const range = globalMax - globalMin;
    if (range === 0) return 'Average';
    const third = range / 3;
    if (avgPrice < globalMin + third) return 'Cheaper';
    if (avgPrice < globalMin + 2 * third) return 'Average';
    return 'Expensive';
}

type ShopWithProductsAndFavorites = (ShopWithPrice['shops'] & { products: Product[], favorites: {user_id: string}[] });

export function ConsumerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const { getLocation, loading: locationLoading } = useLocation();
  const [shops, setShops] = useState<ShopWithPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('distance');
  const [hasLocation, setHasLocation] = useState(false);
  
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
            if (profileData?.default_latitude && profileData?.default_longitude) {
                setHasLocation(true);
            }
        }
    }
    
    fetchUserAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
             supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => {
                setProfile(data);
                if (data?.default_latitude && data?.default_longitude) {
                    setHasLocation(true);
                }
             });
        } else {
            setProfile(null);
        }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchData = useCallback(async () => {
      if (!profile) return;
      setLoading(true);
      
      const { data, error } = await supabase
        .from('shops')
        .select('*, products(*), favorites(user_id)');

      if (error) {
        console.error('Error fetching shops:', error);
        setShops([]);
      } else if (data) {
        const shopsWithProducts = data as any[];

        const allAvgPrices: number[] = shopsWithProducts.map(s => {
            if (!s.products || s.products.length === 0) return 0;
            const total = s.products.reduce((acc: number, p: Product) => acc + p.price, 0);
            return total / s.products.length;
        }).filter((p: number) => p > 0);

        const minPrice = Math.min(...allAvgPrices);
        const maxPrice = Math.max(...allAvgPrices);
        
        const shopsWithDetails: ShopWithPrice[] = shopsWithProducts.map(shop => {
            const avgPrice = (!shop.products || shop.products.length === 0) ? 0 : shop.products.reduce((acc: number, p: Product) => acc + p.price, 0) / shop.products.length;

            return {
                ...shop,
                distance: (profile.default_latitude && profile.default_longitude && shop.latitude && shop.longitude)
                    ? getDistance(profile.default_latitude, profile.default_longitude, shop.latitude, shop.longitude)
                    : Infinity,
                average_price: avgPrice,
                price_level: calculatePriceLevel(avgPrice, minPrice, maxPrice),
                is_open: true, // Placeholder
                shop_type: null, // Placeholder
            };
        }).sort((a,b) => a.distance - b.distance);

        setShops(shopsWithDetails);
      } else {
        setShops([]);
      }

      setLoading(false);
  }, [profile, supabase]);


  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleProductSearch = async () => {
    if (!productSearchTerm.trim()) {
        setProductResults([]);
        setHasSearched(false);
        return;
    }
    setIsSearchingProducts(true);
    setHasSearched(true);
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
  
  const clearSearch = () => {
    setProductSearchTerm('');
    setProductResults([]);
    setHasSearched(false);
  }

  const sortedAndFilteredShops = useMemo(() => {
    let sorted = [...shops];
    if (sortBy === 'distance') {
      sorted.sort((a, b) => a.distance - b.distance);
    } else if (sortBy === 'price') {
      sorted.sort((a, b) => {
        if (a.average_price <= 0) return 1;
        if (b.average_price <= 0) return -1;
        return a.average_price - b.average_price;
      });
    }

    if (selectedCategory === 'all') {
      return sorted;
    }
    return sorted.filter(shop => shop.category === selectedCategory);
  }, [shops, sortBy, selectedCategory]);

  const categories = useMemo(() => {
    const cats = new Set(shops.map((shop) => shop.category).filter(Boolean));
    return ['all', ...Array.from(cats)] as string[];
  }, [shops]);
  
  if (!profile) {
      return <ShopListSkeleton />;
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
        <div className="container mx-auto p-4 flex flex-col gap-4">
             <h1 className="text-xl md:text-2xl font-headline font-bold text-foreground self-start">
                <span className="w-fancy-letter">W</span>indo<span className="m-fancy-letter">M</span>art
            </h1>
            <div className="flex items-center gap-2">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                    <Input 
                        placeholder="Search for products..."
                        className="pl-9 bg-card rounded-full shadow-sm"
                        value={productSearchTerm}
                        onChange={(e) => setProductSearchTerm(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleProductSearch()}
                    />
                </div>
                {hasSearched ? (
                    <Button variant="ghost" size="icon" className="rounded-full" onClick={clearSearch}>
                        <X className="h-5 w-5" />
                    </Button>
                ) : (
                    <Button onClick={handleProductSearch} size="icon" className="rounded-full" disabled={isSearchingProducts}>
                        {isSearchingProducts ? <Loader2 className="animate-spin"/> : <Search />}
                    </Button>
                )}
            </div>
            {!hasSearched && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 -mb-2">
                    <Select onValueChange={setSortBy} defaultValue={sortBy}>
                        <SelectTrigger className="w-auto flex-none sm:w-[150px] bg-card rounded-full shadow-sm">
                             <SlidersHorizontal className="h-4 w-4 mr-2 text-muted-foreground" />
                            <SelectValue placeholder="Sort by" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="distance"><ArrowDownUp className="mr-2 h-4 w-4 inline-block" /> Distance</SelectItem>
                            <SelectItem value="price"><DollarSign className="mr-2 h-4 w-4 inline-block" /> Price</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select onValueChange={setSelectedCategory} defaultValue={selectedCategory}>
                        <SelectTrigger className="w-auto flex-none sm:w-[180px] bg-card rounded-full shadow-sm">
                            <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(category => (
                            <SelectItem key={category} value={category} className="capitalize">
                                {category === 'all' ? 'All Categories' : category}
                            </SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
        </div>
      </header>

      <main className="container mx-auto py-4">
        {isSearchingProducts || (loading && !hasSearched) ? (
          <ShopListSkeleton />
        ) : hasSearched ? (
           <div>
            <h2 className="text-xl font-bold px-4 mb-4">Found {productResults.length} result(s) for "{productSearchTerm}"</h2>
             {productResults.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 sm:px-0">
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
                    Try a different search term.
                    </p>
                </div>
            )}
           </div>
        ) : sortedAndFilteredShops.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 px-4 sm:px-0">
            {sortedAndFilteredShops.map((shop, index) => (
              <div key={shop.id} className="fade-in" style={{ animationDelay: `${index * 50}ms`}}>
                <ShopCard shop={shop} user={user} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg mt-16">
            <h3 className="mt-4 text-xl font-semibold">No Shops Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your filters or check back later.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

    