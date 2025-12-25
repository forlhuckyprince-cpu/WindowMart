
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { saveShop } from '@/lib/actions/shop';
import { Shop } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Upload } from 'lucide-react';
import { LocationPicker } from '@/components/shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import Image from 'next/image';

const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  image: z.instanceof(File).optional(),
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

  const initialCenter =
    shop?.latitude && shop?.longitude
      ? { lat: shop.latitude, lng: shop.longitude }
      : { lat: 5.6037, lng: -0.1870 }; // Default to Accra
  
  const [location, setLocation] = useState(initialCenter);

  const form = useForm<z.infer<typeof shopSchema>>({
    resolver: zodResolver(shopSchema),
    defaultValues: {
      shop_name: shop?.shop_name || '',
      description: shop?.description || '',
      category: shop?.category || '',
      latitude: shop?.latitude || undefined,
      longitude: shop?.longitude || undefined,
      image: undefined,
    },
  });
  
  useEffect(() => {
    if (state.status === 'success') {
      toast({
        title: 'Success!',
        description: state.message as string,
      });
      if (state.imageUrl) {
        setImagePreview(state.imageUrl);
      }
      form.reset(form.getValues()); // Mark form as not dirty
    } else if (state.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: state.message as string,
      });
    }
  }, [state, toast, form]);

  const handleLocationChange = (lat: number, lng: number) => {
    setLocation({ lat, lng });
    form.setValue('latitude', lat, { shouldDirty: true });
    form.setValue('longitude', lng, { shouldDirty: true });
  };

  const handleGetCurrentLocation = () => {
    getLocation({
        onSuccess: (position) => {
            handleLocationChange(position.coords.latitude, position.coords.longitude);
            toast({ title: "Location Updated", description: "Your shop's location has been set."})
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
  
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        setImagePreview(URL.createObjectURL(file));
        form.setValue('image', file, { shouldValidate: true, shouldDirty: true });
    } else {
        setImagePreview(shop?.image_url || null);
        form.setValue('image', undefined);
    }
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
                           <FormItem>
                              <FormLabel>Shop Image</FormLabel>
                              <div className="mt-2 aspect-video w-full relative bg-muted rounded-lg flex items-center justify-center">
                                  {imagePreview ? (
                                      <Image src={imagePreview} alt="Shop preview" fill className="object-cover rounded-lg" />
                                  ) : (
                                      <div className="text-muted-foreground text-sm">No image</div>
                                  )}
                                  <div className="absolute inset-0">
                                      <div className="relative w-full h-full">
                                            <div className="absolute bottom-2 right-2">
                                              <Button type="button" size="sm" asChild>
                                                  <label htmlFor="shop-image-upload" className="cursor-pointer">
                                                      <Upload className="mr-2 h-4 w-4"/>
                                                      Upload
                                                  </label>
                                              </Button>
                                            </div>
                                            <FormControl>
                                                <Input
                                                    id="shop-image-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    className="opacity-0 w-full h-full cursor-pointer absolute inset-0"
                                                    {...form.register('image', { onChange: handleImageChange })}
                                                />
                                            </FormControl>
                                      </div>
                                  </div>
                              </div>
                               <FormMessage>{form.formState.errors.image?.message}</FormMessage>
                            </FormItem>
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
                </CardContent>
                <CardFooter>
                     <Button type="submit" disabled={isPending || !form.formState.isDirty}>
                        {isPending ? <Loader2 className="animate-spin" /> : 'Save Changes'}
                    </Button>
                </CardFooter>
            </form>
        </Form>
    </Card>
  );
}
