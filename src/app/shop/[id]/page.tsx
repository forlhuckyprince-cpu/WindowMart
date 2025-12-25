
import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { MapPin, ShoppingBag, LogIn, Phone, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShopWithProductsAndOwner } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

async function getShop(id: string): Promise<ShopWithProductsAndOwner | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('shops')
    .select('*, products(*), profiles(*)')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }
  return data;
}

function ProductsSection({ products, isLoggedIn }: { products: ShopWithProductsAndOwner['products'], isLoggedIn: boolean }) {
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
                                {product.image_url ? (
                                    <Image src={product.image_url} alt={product.name} fill className="object-cover" />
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

  return (
    <div className="container mx-auto py-8">
      <div className="relative h-64 md:h-80 rounded-lg overflow-hidden mb-8 shadow-lg bg-muted">
          {shop.image_url ? (
            <Image src={shop.image_url} alt={shop.shop_name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <ShoppingBag className="w-16 h-16"/>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-0 left-0 p-8">
              <h1 className="text-4xl md:text-5xl font-bold text-white">{shop.shop_name}</h1>
              {shop.category && <Badge className="mt-2 text-sm">{shop.category}</Badge>}
          </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <h2 className="text-2xl font-bold tracking-tight mb-4 flex items-center gap-2"><ShoppingBag className="h-6 w-6 text-primary"/> Products</h2>
             <ProductsSection products={shop.products} isLoggedIn={!!user} />
          </div>
          <div>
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
                         {shop.latitude && shop.longitude && (
                            <Button asChild size="sm" className="mt-2" disabled={!user}>
                                <Link href={user ? `/map/${shop.id}` : '/login'}>View on Map</Link>
                            </Button>
                        )}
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
      </div>
    </div>
  );
}

    