
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useActionState, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { saveShop } from '@/lib/actions/shop';
import { Shop } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Upload } from 'lucide-react';
import { LocationPicker } from '@/components/shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import Image from 'next/image';
import { uploadImage } from '@/lib/actions/image';

const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  image_url: z.string().optional(),
});

type MyShopFormProps = {
  shop: Shop | null;
  apiKey: string;
};

export function MyShopForm({ shop, apiKey }: MyShopFormProps) {
  const [state, dispatch, isPending] = useActionState(saveShop, { status: '', message: '' });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();
  const [imagePreview, setImagePreview] = useState<string | null>(shop?.image_url || null);
  const [isUploading, setIsUploading] = useState(false);

  const initialCenter =
    shop?.latitude && shop?.longitude
      ? { lat: shop.latitude, lng: shop.longitude }
      : { lat: 37.7749, lng: -122.4194 };
  
  const [location, setLocation] = useState(initialCenter);

  const form = useForm<z.infer<typeof shopSchema>>({
    resolver: zodResolver(shopSchema),
    defaultValues: {
      shop_name: shop?.shop_name || '',
      description: shop?.description || '',
      category: shop?.category || '',
      latitude: shop?.latitude || initialCenter.lat,
      longitude: shop?.longitude || initialCenter.lng,
      image_url: shop?.image_url || '',
    },
  });
  
  useEffect(() => {
    if (state.status === 'success') {
      toast({
        title: 'Success!',
        description: state.message as string,
      });
    } else if (state.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: state.message as string,
      });
    }
  }, [state, toast]);

  const handleLocationChange = (lat: number, lng: number) => {
    setLocation({ lat, lng });
    form.setValue('latitude', lat);
    form.setValue('longitude', lng);
  };

  const handleGetCurrentLocation = () => {
    getLocation({
        onSuccess: (position) => {
            handleLocationChange(position.coords.latitude, position.coords.longitude);
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Location Error',
                description: `Could not get your location: ${error.message}`,
            });
        }
    })
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImagePreview(URL.createObjectURL(file));
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    
    const result = await uploadImage(formData);

    if (result.status === 'success' && result.url) {
        form.setValue('image_url', result.url);
        setImagePreview(result.url);
        toast({ title: 'Image Uploaded', description: 'Your shop image has been updated.' });
    } else {
        toast({ variant: 'destructive', title: 'Upload Failed', description: result.message });
        setImagePreview(shop?.image_url || null); // Revert on failure
    }
    setIsUploading(false);
  }
  
  return (
    <Card>
        <Form {...form}>
            <form action={dispatch}>
                {shop?.id && <input type="hidden" name="shop_id" value={shop.id} />}
                <CardHeader>
                    <CardTitle>{shop ? 'Edit Your Shop' : 'Create Your Shop'}</CardTitle>
                    <CardDescription>
                    {shop ? 'Update the details for your shop.' : 'Fill out the form to get your shop listed.'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-6">
                            <div>
                                <FormLabel>Shop Image</FormLabel>
                                <div className="mt-2 aspect-video w-full relative bg-muted rounded-lg flex items-center justify-center">
                                    {imagePreview ? (
                                        <Image src={imagePreview} alt="Shop preview" fill className="object-cover rounded-lg" />
                                    ) : (
                                        <div className="text-muted-foreground text-sm">No image</div>
                                    )}
                                    {(isUploading) && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                                            <Loader2 className="animate-spin text-white" />
                                        </div>
                                    )}
                                    <FormField
                                        control={form.control}
                                        name="image_url"
                                        render={({ field }) => (
                                        <FormItem className="absolute inset-0">
                                            <FormLabel className="sr-only">Shop Image</FormLabel>
                                            <FormControl>
                                            <div className="relative w-full h-full">
                                                <input
                                                    id="shop-image-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleImageUpload}
                                                    className="opacity-0 w-full h-full cursor-pointer absolute inset-0"
                                                    disabled={isUploading}
                                                />
                                                <div className="absolute bottom-2 right-2">
                                                    <Button type="button" size="sm" asChild>
                                                        <label htmlFor="shop-image-upload">
                                                            <Upload className="mr-2 h-4 w-4"/>
                                                            Upload
                                                        </label>
                                                    </Button>
                                                </div>
                                            </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                             <FormField
                                control={form.control}
                                name="shop_name"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Shop Name</FormLabel>
                                    <FormControl>
                                    <Input placeholder="e.g., The Corner Bookstore" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Category</FormLabel>
                                    <FormControl>
                                    <Input placeholder="e.g., Books, Cafe, Apparel" {...field} />
                                    </FormControl>
                                    <FormDescription>
                                        A category helps customers find your shop.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Shop Description</FormLabel>
                                    <FormControl>
                                    <Textarea
                                        placeholder="Tell us a little bit about your shop"
                                        className="resize-none"
                                        {...field}
                                    />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </div>
                        <div className="space-y-2">
                             <div className="flex justify-between items-center">
                                <div>
                                    <FormLabel>Shop Location</FormLabel>
                                    <FormDescription>
                                        Click on the map or use your current location.
                                    </FormDescription>
                                </div>
                                <Button type="button" variant="outline" size="sm" onClick={handleGetCurrentLocation} disabled={locationLoading}>
                                    {locationLoading ? <Loader2 className="animate-spin" /> : <LocateFixed />}
                                    Use My Location
                                </Button>
                             </div>
                             <Card className="aspect-video overflow-hidden">
                                <LocationPicker 
                                    apiKey={apiKey}
                                    center={location}
                                    onLocationChange={handleLocationChange}
                                />
                             </Card>
                             <FormField control={form.control} name="latitude" render={({ field }) => <input type="hidden" {...field} />} />
                             <FormField control={form.control} name="longitude" render={({ field }) => <input type="hidden" {...field} />} />
                        </div>
                    </div>
                     <Button type="submit" disabled={isPending || isUploading}>
                        {isPending ? <Loader2 className="animate-spin" /> : 'Save Changes'}
                    </Button>
                </CardContent>
            </form>
        </Form>
    </Card>
  );
}

    