
import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { MapPin, ShoppingBag, LogIn, Phone, Mail, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShopWithDetails } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Reviews } from '@/components/shared/reviews';
import { FavoriteButton } from '@/components/shared/favorite-button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';

async function getShop(id: string): Promise<ShopWithDetails | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('shops')
    .select('*, products(*), reviews(*, profiles(id, username, avatar_url)), profiles(*), favorites(user_id)')
    .eq('id', id)
    .single();

  if (error || !data) {
    console.error('Error fetching shop:', error);
    return null;
  }
  
  // Supabase types can be tricky. We manually cast here.
  const shop: any = data;

  return {
    ...shop,
    products: shop.products || [],
    reviews: shop.reviews || [],
    profiles: shop.profiles || null,
    favorites: shop.favorites || [],
  };
}

function ProductsSection({ products, isLoggedIn }: { products: ShopWithDetails['products'], isLoggedIn: boolean }) {
    if (!isLoggedIn) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm">
                <LogIn className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="mt-4 text-xl font-semibold">Log In to See Products</h3>
                <p className="mt-1 text-sm text-muted-foreground">Create an account or sign in to view this shop's full product catalog.</p>
                <Button asChild className="mt-4">
                    <Link href="/login">Log In / Sign Up</Link>
                </Button>
            </div>
        )
    }

    if (products.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm">
                <ShoppingBag className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="mt-4 text-xl font-semibold">No Products Yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">This shop hasn't added any products.</p>
            </div>
        )
    }
    
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map(product => {
                return (
                     <Card key={product.id} className="overflow-hidden">
                        <CardHeader className="p-0">
                            <div className="relative h-48 w-full bg-muted">
                                {product.image_urls && product.image_urls.length > 0 ? (
                                    <Carousel>
                                        <CarouselContent>
                                            {product.image_urls.map((url, index) => (
                                                <CarouselItem key={index}>
                                                    <div className="relative h-48 w-full">
                                                        <Image src={url} alt={`${product.name} image ${index + 1}`} fill className="object-cover" />
                                                    </div>
                                                </CarouselItem>
                                            ))}
                                        </CarouselContent>
                                        {product.image_urls.length > 1 && (
                                            <>
                                                <CarouselPrevious className="absolute left-2 top-1/2 -translate-y-1/2" />
                                                <CarouselNext className="absolute right-2 top-1/2 -translate-y-1/2" />
                                            </>
                                        )}
                                    </Carousel>
                                ) : (
                                   <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                        <ShoppingBag className="w-10 h-10"/>
                                   </div>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="p-4">
                            <CardTitle className="text-lg">{product.name}</CardTitle>
                            <p className="text-xl font-semibold text-primary mt-1">GHC{product.price.toFixed(2)}</p>
                            <CardDescription className="mt-2 text-sm line-clamp-3">{product.description}</CardDescription>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}

export default async function ShopPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const shop = await getShop(params.id);
  const { data: { user } } = await supabase.auth.getUser();

  if (!shop) {
    notFound();
  }
  
  const ownerProfile = shop.profiles;
  const isFavorited = !!user && shop.favorites.some(fav => fav.user_id === user.id);
  const averageRating = shop.reviews.length > 0
    ? shop.reviews.reduce((acc, review) => acc + review.rating, 0) / shop.reviews.length
    : 0;

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="relative h-60 md:h-80 rounded-lg overflow-hidden shadow-lg bg-muted">
          {shop.image_url ? (
            <Image src={shop.image_url} alt={shop.shop_name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <ShoppingBag className="w-16 h-16"/>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-0 left-0 p-4 md:p-8">
              <h1 className="text-3xl md:text-5xl font-bold text-white">{shop.shop_name}</h1>
              <div className="flex items-center gap-4 mt-2">
                {shop.category && <Badge className="text-sm">{shop.category}</Badge>}
                {shop.reviews.length > 0 && (
                    <div className="flex items-center gap-1 text-yellow-300 font-bold">
                        <Star className="w-5 h-5 fill-current" />
                        <span>{averageRating.toFixed(1)} ({shop.reviews.length})</span>
                    </div>
                )}
              </div>
          </div>
          <div className="absolute top-4 right-4">
            <FavoriteButton shopId={shop.id} isFavorited={isFavorited} user={user} />
          </div>
      </div>
      
      <div className="flex flex-col md:flex-row md:gap-8">
          <div className="w-full md:w-1/3 md:order-2 mb-8 md:mb-0">
              <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary"/>Shop Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <h4 className="font-semibold">Description</h4>
                        <p className="text-muted-foreground text-sm">{shop.description || 'No description available.'}</p>
                    </div>
                     <div>
                        <h4 className="font-semibold">Location</h4>
                        <p className="text-muted-foreground text-sm">
                            {shop.latitude && shop.longitude ? 
                                (user ? 'Location set on map.' : 'Log in to view location.') 
                                : 'Location not set.'}
                        </p>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="inline-block mt-2">
                                <Button asChild size="sm" disabled={!user || !shop.latitude}>
                                    <Link href={user ? `/map/${shop.id}` : `/login?next=/shop/${shop.id}`}>View on Map</Link>
                                </Button>
                              </div>
                            </TooltipTrigger>
                            {!user && shop.latitude && (
                               <TooltipContent>
                                <p>Log in to view map</p>
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </TooltipProvider>
                    </div>
                    {(ownerProfile?.phone || ownerProfile?.public_email) && (
                        <div>
                            <h4 className="font-semibold">Contact</h4>
                            <div className="space-y-1 mt-1">
                                {ownerProfile.phone && (
                                    <a href={`tel:${ownerProfile.phone}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
                                        <Phone className="h-4 w-4" />
                                        <span>{ownerProfile.phone}</span>
                                    </a>
                                )}
                                {ownerProfile.public_email && (
                                    <a href={`mailto:${ownerProfile.public_email}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
                                        <Mail className="h-4 w-4" />
                                        <span>{ownerProfile.public_email}</span>
                                    </a>
                                )}
                            </div>
                        </div>
                    )}
                </CardContent>
              </Card>
          </div>
          <div className="w-full md:w-2/3 md:order-1">
            <div className="space-y-8">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight mb-4 flex items-center gap-2"><ShoppingBag className="h-6 w-6 text-primary"/> Products</h2>
                    <ProductsSection products={shop.products} isLoggedIn={!!user} />
                </div>
                <div>
                    <Reviews shop={shop} user={user} />
                </div>
            </div>
          </div>
      </div>
    </div>
  );
}
