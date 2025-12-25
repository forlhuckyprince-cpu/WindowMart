'use client';

import { ProductWithShop } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';

export function ProductCard({ product }: { product: ProductWithShop }) {
    const primaryImage = product.image_urls?.[0];
    return (
        <Card className="overflow-hidden group">
             <Link href={`/shop/${product.shop_id}`}>
                <CardHeader className="p-0">
                    <div className="relative h-48 w-full bg-muted overflow-hidden">
                        {primaryImage ? (
                            <Image src={primaryImage} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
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
                    <CardDescription className="mt-2 text-sm line-clamp-2">{product.description}</CardDescription>
                </CardContent>
                <CardFooter>
                    <p className="text-sm font-medium text-muted-foreground">Sold by: <span className="text-foreground font-semibold">{product.shops?.shop_name}</span></p>
                </CardFooter>
            </Link>
        </Card>
    )
}
