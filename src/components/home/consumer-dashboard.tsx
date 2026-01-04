
'use client';

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useLocation } from '@/hooks/use-location';
import { createClient } from '@/lib/supabase/client';
import { ShopWithPrice, ProductWithShop, Profile, Product, Shop, SearchSuggestionsOutput } from '@/lib/types';
import { ShopListItem } from '@/components/shared/shop-list-item';
import { Loader2, Search, SlidersHorizontal, MapPin, Shirt, ShoppingCart, Smartphone, Store, LocateFixed, RefreshCw, X, Sparkles, SearchIcon } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { User } from '@supabase/supabase-js';
import { Button } from '../ui/button';
import { toast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { ProductCard } from '../shared/product-card';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { smartSearch } from '@/ai/flows/smart-search-flow';
import { getSearchSuggestions } from '@/ai/flows/search-suggestions-flow';
import { useDebounce } from '@/hooks/use-debounce';

function DashboardSkeleton() {
    return (
        <div className="p-4 space-y-6 animate-pulse">
            <div className="space-y-2">
                <Skeleton className="h-8 w-40" />
                <Skeleton className="h-5 w-52" />
            </div>
            <Skeleton className="h-14 w-full rounded-full" />
            <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                 <div className="flex gap-4 overflow-x-hidden">
                    <Skeleton className="h-24 w-24 rounded-2xl flex-shrink-0" />
                    <Skeleton className="h-24 w-24 rounded-2xl flex-shrink-0" />
                    <Skeleton className="h-24 w-24 rounded-2xl flex-shrink-0" />
                </div>
            </div>
            <div className="space-y-4">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-28 w-full rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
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

const categoryStyles: { [key: string]: { icon: React.ElementType, color: string } } = {
    'Groceries': { icon: ShoppingCart, color: 'bg-green-100 text-green-800' },
    'Electronics': { icon: Smartphone, color: 'bg-blue-100 text-blue-800' },
    'Apparel': { icon: Shirt, color: 'bg-rose-100 text-rose-800' },
    'Books': { icon: Store, color: 'bg-orange-100 text-orange-800' },
    'Cafe': { icon: Store, color: 'bg-yellow-100 text-yellow-800' },
    'default': { icon: Store, color: 'bg-slate-100 text-slate-800' },
};


export function ConsumerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const { location, setLocation, getLocation, loading: locationLoading } = useLocation();
  const [shops, setShops] = useState<ShopWithPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [productResults, setProductResults] = useState<ProductWithShop[]>([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsOutput>({ suggestions: [] });
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const debouncedSearchTerm = useDebounce(productSearchTerm, 300);

  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);

   useEffect(() => {
    const fetchUserAndProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);
        if (user) {
            const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
            setProfile(profileData);
            
            // Use default location if available, otherwise get current location.
            if (profileData?.default_latitude && profileData?.default_longitude) {
                // To maintain consistency, we set a "fake" GeolocationPosition object.
                // This isn't ideal but works for our use case.
                setLocation({
                    coords: {
                        latitude: profileData.default_latitude,
                        longitude: profileData.default_longitude,
                        accuracy: 100,
                        altitude: null,
                        altitudeAccuracy: null,
                        heading: null,
                        speed: null,
                    },
                    timestamp: Date.now(),
                });
            } else {
                 getLocation({ onSuccess: () => toast({ title: 'Location found', description: 'Using your current location.'})});
            }
        } else {
            // Not logged in, just get current location
            getLocation({ onSuccess: () => toast({ title: 'Location found', description: 'Using your current location.'})});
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const viewerRole = profile?.role ?? null;
  
      // Step 1: Fetch all shops and all products
      const [{ data: shopsData, error: shopsError }, { data: productsData, error: productsError }] = await Promise.all([
        supabase.from('shops').select('*'),
        supabase.from('products').select('*')
      ]);
  
      if (shopsError || productsError) {
        console.error('Error fetching data:', shopsError || productsError);
        setShops([]);
        setLoading(false);
        return;
      }
  
      const ownerIds = Array.from(new Set(shopsData.map(shop => shop.owner_id)));
  
      // Step 2: Fetch roles for all unique owners
      const { data: ownersData, error: ownersError } = await supabase
        .from('profiles')
        .select('id, role')
        .in('id', ownerIds);
      
      if (ownersError) {
        console.error('Error fetching owner roles:', ownersError);
        // Continue without roles if this fails, better than showing nothing
      }
      
      const ownerRoles = new Map(ownersData?.map(o => [o.id, o.role]));
  
      const productsByShopId = (productsData || []).reduce((acc, product) => {
        if (!acc[product.shop_id]) {
          acc[product.shop_id] = [];
        }
        acc[product.shop_id].push(product);
        return acc;
      }, {} as Record<string, Product[]>);
  
      const allShops = (shopsData || []).map(shop => ({
        ...shop,
        role: ownerRoles.get(shop.owner_id) || null,
        products: productsByShopId[shop.id] || []
      }));
  
      const visibleShops = (viewerRole === 'consumer' || viewerRole === null)
        ? allShops.filter(shop => shop.role !== 'wholesaler')
        : allShops;
  
      const allAvgPrices: number[] = visibleShops
        .map(s => {
          if (!s.products || s.products.length === 0) return 0;
          const total = s.products.reduce((acc: number, p: Product) => acc + p.price, 0);
          return total / s.products.length;
        })
        .filter((p: number) => p > 0);
  
      const minPrice = allAvgPrices.length > 0 ? Math.min(...allAvgPrices) : 0;
      const maxPrice = allAvgPrices.length > 0 ? Math.max(...allAvgPrices) : 0;
  
      const currentLat = location?.coords.latitude;
      const currentLng = location?.coords.longitude;
  
      const shopsWithDetails: ShopWithPrice[] = visibleShops.map(shop => {
        const avgPrice = (!shop.products || shop.products.length === 0)
          ? 0
          : shop.products.reduce((acc: number, p: Product) => acc + p.price, 0) / shop.products.length;
  
        return {
          ...shop,
          distance: (currentLat && currentLng && shop.latitude && shop.longitude)
            ? getDistance(currentLat, currentLng, shop.latitude, shop.longitude)
            : Infinity,
          average_price: avgPrice,
          price_level: calculatePriceLevel(avgPrice, minPrice, maxPrice),
          is_open: true, // Placeholder
          shop_type: (shop.role as 'retailer' | 'wholesaler' | null) || null,
          products: shop.products || [],
          profiles: null, // ensure profiles is not an array
        };
      }).sort((a, b) => a.distance - b.distance);
  
      setShops(shopsWithDetails);
    } catch (err) {
      console.error('An unexpected error occurred in fetchData:', err);
    } finally {
      setLoading(false);
    }
  }, [profile, supabase, location]);

  // Fetch data on initial load and whenever location or profile changes
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  useEffect(() => {
    if (debouncedSearchTerm && debouncedSearchTerm.length > 2) {
      setIsFetchingSuggestions(true);
      getSearchSuggestions(debouncedSearchTerm)
        .then(setSuggestions)
        .catch(err => {
          console.error("Error fetching suggestions:", err);
          setSuggestions({ suggestions: [] });
        })
        .finally(() => setIsFetchingSuggestions(false));
    } else {
      setSuggestions({ suggestions: [] });
    }
  }, [debouncedSearchTerm]);
  
  const handleRefreshLocation = () => {
      getLocation({
          onSuccess: () => {
              toast({ title: 'Location Updated', description: 'Distances have been recalculated.' });
          },
          onError: (err) => {
              toast({
                  variant: 'destructive',
                  title: 'Location Error',
                  description: `Could not get your location: ${err.message}`,
              });
          }
      });
  }

  const handleProductSearch = async (e: React.FormEvent, term?: string) => {
    e.preventDefault();
    const searchTermToUse = term || productSearchTerm;
    if (!searchTermToUse.trim()) {
        setHasSearched(false);
        setProductResults([]);
        return;
    }
    setHasSearched(true);
    setIsSearchingProducts(true);
    setSuggestions({ suggestions: [] });

    try {
        const searchAnalysis = await smartSearch(searchTermToUse);
        
        let query = supabase
            .from('products')
            .select('*, shops(*)');

        const searchTerm = searchAnalysis.productName || searchAnalysis.originalQuery;
        
        query = query.textSearch('name', `'${searchTerm}'`, { type: 'websearch' });
        
        if (searchAnalysis.category) {
            query = query.ilike('shops.category', `%${searchAnalysis.category}%`);
        }

        const { data, error } = await query;
    
        if (error) {
            throw error;
        }

        let finalResults = data as ProductWithShop[];

        if (searchAnalysis.priceQualifier === 'cheap') {
            finalResults.sort((a, b) => a.price - b.price);
        } else if (searchAnalysis.priceQualifier === 'expensive') {
            finalResults.sort((a, b) => b.price - a.price);
        }

        setProductResults(finalResults);

    } catch (error: any) {
        console.error('Error searching products:', error);
        toast({ variant: 'destructive', title: 'Search Error', description: 'Could not perform smart search.'});
        setProductResults([]);
    } finally {
        setIsSearchingProducts(false);
    }
  };
  
  const handleSuggestionClick = (suggestion: string) => {
    setProductSearchTerm(suggestion);
    setSuggestions({ suggestions: [] });
    // We need to trigger the form submission manually
    // This is a bit of a hack, but it's the simplest way to reuse the existing search logic
    if(formRef.current) {
        const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
        handleProductSearch(fakeEvent, suggestion);
    }
  }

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
    <div className="min-h-screen">
      <header className="sticky top-0 bg-background/80 z-10 backdrop-blur-sm pt-4">
        <div className="text-center mb-2">
            <h1 className="text-xl md:text-2xl font-headline font-bold text-foreground">
                <span className="w-fancy-letter">W</span>indow<span className="m-fancy-letter">M</span>art
            </h1>
        </div>
        <div className="px-4 relative">
            <form onSubmit={handleProductSearch} ref={formRef}>
                <div className="relative">
                    <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-amber-500"/>
                    <Input 
                        placeholder="Smart search for products or vendors..."
                        className="pl-12 bg-card/80 rounded-full h-14 shadow-lg border-2 border-transparent focus-visible:border-secondary focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-foreground/30"
                        value={productSearchTerm}
                        onChange={(e) => setProductSearchTerm(e.target.value)}
                        onFocus={() => setIsFetchingSuggestions(true)}
                        onBlur={() => setTimeout(() => setIsFetchingSuggestions(false), 150)}
                    />
                    {productSearchTerm && (
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className="absolute right-4 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full"
                        onClick={() => {
                          setProductSearchTerm('');
                          setHasSearched(false);
                          setSuggestions({ suggestions: [] });
                        }}
                      >
                        <X className="h-4 w-4"/>
                      </Button>
                    )}
                </div>
            </form>
             {isFetchingSuggestions && suggestions.suggestions.length > 0 && (
                <div className="absolute top-full left-4 right-4 mt-2 bg-background rounded-2xl shadow-lg border border-border/20 overflow-hidden z-20">
                    <ul>
                        {suggestions.suggestions.map((s, i) => (
                           <li key={i} onMouseDown={() => handleSuggestionClick(s)} className="suggestion-item flex items-center gap-3">
                                <SearchIcon className="h-4 w-4 text-muted-foreground" />
                                <span>{s}</span>
                           </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
        {!hasSearched && (
            <div className="px-4 mt-2">
                <h1 className="text-3xl font-bold tracking-tight mb-1">Hello, {profile?.username || 'Guest'}!</h1>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <p className={cn("flex items-center gap-1.5", profile?.default_latitude && "text-green-600 font-medium")}>
                            <MapPin className="h-4 w-4 text-teal-500" />
                            {locationLoading ? 'Finding location...' : locationText}
                        </p>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={handleRefreshLocation} disabled={locationLoading}>
                            {locationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                            <span className="sr-only">Refresh location</span>
                        </Button>
                    </div>
                </div>
            </div>
        )}
      </header>

      <main className="space-y-8 py-4">
        {!hasSearched ? (
            <>
                <section>
                    <h2 className="text-lg font-bold mb-3 px-4">Categories</h2>
                    <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar px-4" style={{scrollSnapType: 'x mandatory'}}>
                         <div className="flex flex-col items-center gap-2 flex-shrink-0" style={{scrollSnapAlign: 'start'}} onClick={() => setSelectedCategory('all')}>
                            <button className={cn(
                                "h-16 w-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                                selectedCategory === 'all' ? 'bg-gradient-to-br from-primary to-secondary text-primary-foreground scale-105' : 'bg-card text-foreground'
                            )}>
                                <Store className="h-6 w-6" />
                            </button>
                            <span className="text-xs font-medium text-foreground">All</span>
                        </div>
                        {displayedCategories.map(cat => {
                            const style = categoryStyles[cat] || categoryStyles.default;
                            return (
                                <div key={cat} className="flex flex-col items-center gap-2 flex-shrink-0" style={{scrollSnapAlign: 'start'}} onClick={() => setSelectedCategory(cat)}>
                                    <button className={cn(
                                        "h-16 w-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                                        selectedCategory === cat ? 'bg-gradient-to-br from-primary to-secondary text-primary-foreground scale-105' : style.color
                                    )}>
                                        <style.icon className="h-6 w-6" />
                                    </button>
                                    <span className="text-xs font-medium text-foreground">{cat}</span>
                                </div>
                            )
                        })}
                    </div>
                </section>
                
                <section>
                    <div className="flex justify-between items-center px-4 mb-3">
                         <div className="flex items-center gap-2">
                           <h2 className="text-lg font-bold text-primary">Nearby Vendors</h2>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-primary/80" onClick={handleRefreshLocation} disabled={locationLoading}>
                               {locationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                <span className="sr-only">Refresh vendors</span>
                           </Button>
                         </div>
                        <Button asChild variant="link" className="text-secondary h-auto p-0">
                            <Link href="/home/shops-map">View Map</Link>
                        </Button>
                    </div>
                    {loading ? (
                         <div className="px-4 space-y-3">
                            <Skeleton className="h-28 w-full rounded-2xl" />
                            <Skeleton className="h-28 w-full rounded-2xl" />
                            <Skeleton className="h-28 w-full rounded-2xl" />
                         </div>
                    ) : filteredShops.length > 0 ? (
                        <div className="px-4 space-y-3">
                            {filteredShops.slice(0, 10).map((shop, i) => (
                                <div key={shop.id} className="fly-in" style={{animationDelay: `${i * 50}ms`}}>
                                    <ShopListItem shop={shop} user={user} />
                                </div>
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
                    <div className="grid grid-cols-2 gap-4 px-4">
                        {productResults.map((product, index) => (
                        <div key={product.id} className="fly-in" style={{ animationDelay: `${index * 50}ms`}}>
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

    