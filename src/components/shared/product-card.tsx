'use client';

import { ProductWithShop } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';

export function ProductCard({ product }: { product: ProductWithShop }) {
    const primaryImage = product.image_urls?.[0];
    
    // Fallback if shops relation is not loaded
    if (!product.shops) {
        return (
            <Card className="overflow-hidden group opacity-50 rounded-2xl">
                 <CardHeader className="p-0">
                    <div className="relative h-40 w-full bg-muted flex items-center justify-center">
                         <ShoppingBag className="w-10 h-10 text-muted-foreground"/>
                    </div>
                 </CardHeader>
                 <CardContent className="p-3">
                    <CardTitle className="text-base line-clamp-2">{product.name}</CardTitle>
                    <p className="text-lg font-semibold text-primary mt-1">GHC{product.price.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground mt-2">Shop information unavailable</p>
                 </CardContent>
            </Card>
        )
    }

    return (
        <Card className="overflow-hidden group flex flex-col h-full rounded-2xl shadow-md border border-border/20">
             <Link href={`/shop/${product.shops.id}`} className="flex flex-col h-full">
                <CardHeader className="p-0">
                    <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
                        {primaryImage ? (
                            <Image src={primaryImage} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                <ShoppingBag className="w-10 h-10"/>
                        </div>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="p-3 flex-grow">
                    <CardTitle className="text-base font-semibold line-clamp-2 leading-tight">{product.name}</CardTitle>
                    <p className="text-lg font-bold text-primary my-1">GHC{product.price.toFixed(2)}</p>
                    <CardDescription className="text-xs line-clamp-2">{product.description}</CardDescription>
                </CardContent>
                <CardFooter className="p-3 bg-muted/20 mt-auto">
                    <p className="text-xs font-medium text-muted-foreground truncate">Sold by: <span className="text-foreground font-semibold">{product.shops.shop_name}</span></p>
                </CardFooter>
            </Link>
        </Card>
    )
}
