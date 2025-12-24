'use client';

import { useEffect, useState, useMemo } from 'react';
import { useLocation } from '@/hooks/use-location';
import { createClient } from '@/lib/supabase/client';
import { Shop, Profile } from '@/lib/types';
import { ShopCard } from './shop-card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '../ui/skeleton';
import { User } from '@supabase/supabase-js';

function ShopListSkeleton() {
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
  const [authChecked, setAuthChecked] = useState(false);
  // Only enable location hook if user is logged in and auth has been checked
  const location = useLocation(!!user && authChecked); 
  const [shops, setShops] = useState<(Shop & { distance: number })[]>([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setAuthChecked(true); // Mark that we have checked auth state
    });
    
    const fetchUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);
        setAuthChecked(true); // Mark that we have checked auth state
    }
    fetchUser();

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchShops = async () => {
      setLoadingShops(true);
      const supabase = createClient();
      const { data, error } = await supabase.from('shops').select('*');
      
      if (error || !data) {
        console.error('Error fetching shops:', error);
        setLoadingShops(false);
        return;
      }

      const canUseLocation = user && location.latitude && location.longitude;

      if (canUseLocation) {
        const shopsWithDistance = data
          .map((shop) => ({
            ...shop,
            distance: getDistance(
              location.latitude!,
              location.longitude!,
              shop.latitude!,
              shop.longitude!
            ),
          }))
          .sort((a, b) => a.distance - b.distance);
        setShops(shopsWithDistance);
      } else {
        // If no user or no location, just set shops without distance
        const shopsWithoutDistance = data.map(shop => ({...shop, distance: Infinity})).sort((a, b) => a.created_at < b.created_at ? 1 : -1);
        setShops(shopsWithoutDistance);
      }
      setLoadingShops(false);
    };

    if (authChecked && !location.loading) {
        fetchShops();
    }
  }, [user, authChecked, location.loading, location.latitude, location.longitude]);

  const categories = useMemo(() => {
    const cats = new Set(shops.map((shop) => shop.category).filter(Boolean));
    return ['all', ...Array.from(cats)] as string[];
  }, [shops]);
  
  const filteredShops = useMemo(() => {
    return shops.filter(shop => {
        const matchesSearch = shop.shop_name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || shop.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });
  }, [shops, searchTerm, selectedCategory]);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Discover Shops</h1>
        <div className="flex flex-col gap-4 md:flex-row">
            <Input 
                placeholder="Search for a shop..." 
                className="max-w-sm" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
            />
            <Select onValueChange={setSelectedCategory} defaultValue="all">
                <SelectTrigger className="w-full md:w-[180px]">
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
        </div>
      </div>
      
      {loadingShops ? (
        <ShopListSkeleton />
      ) : filteredShops.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredShops.map((shop) => (
            <ShopCard key={shop.id} shop={shop} showDistance={!!user && isFinite(shop.distance)} />
          ))}
        </div>
      ) : (
         <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm mt-16">
            <h3 className="mt-4 text-xl font-semibold">No Shops Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                We couldn't find any shops matching your search. Try a different term or category.
            </p>
        </div>
      )}
    </div>
  );
}
