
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { saveShop, updateShopImage } from '@/lib/actions/shop';
import { Shop } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Upload } from 'lucide-react';
import { LocationPicker } from '@/components/shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import Image from 'next/image';

const shopDetailsSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
});

const shopImageSchema = z.object({
  image: z.instanceof(File).refine(file => file.size > 0, 'Please select an image.'),
});

function ShopImageForm({ shop }: { shop: Shop }) {
  const [state, dispatch, isPending] = useActionState(updateShopImage, { status: '', message: '' });
  const { toast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(shop.image_url);

  const form = useForm<z.infer<typeof shopImageSchema>>({
    resolver: zodResolver(shopImageSchema),
    defaultValues: { image: undefined },
  });

  const { register, handleSubmit, formState } = form;

  useEffect(() => {
    if (state?.status) {
      const variant = state.status === 'error' ? 'destructive' : 'default';
      toast({
        title: state.status === 'error' ? 'Error' : 'Success!',
        description: state.message,
        variant,
      });
    }
  }, [state, toast]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImagePreview(URL.createObjectURL(file));
      form.setValue('image', file, { shouldValidate: true });
    }
  };

  return (
    <Form {...form}>
       <form
        action={dispatch}
        className="space-y-4"
      >
        <input type="hidden" name="shop_id" value={shop.id} />
        <FormItem>
          <FormLabel>Shop Image</FormLabel>
          <div className="mt-2 aspect-video w-full relative bg-muted rounded-lg flex items-center justify-center">
            {imagePreview ? (
              <Image src={imagePreview} alt="Shop preview" fill className="object-cover rounded-lg" />
            ) : (
              <div className="text-muted-foreground text-sm">No image</div>
            )}
          </div>
        </FormItem>
         <div className="flex items-center gap-4">
             <FormField
              control={form.control}
              name="image"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Button type="button" variant="outline" asChild>
                      <label htmlFor="shop-image-upload" className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4" />
                        Choose Image
                        <Input
                          id="shop-image-upload"
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          name="image"
                          onChange={(e) => {
                            field.onChange(e.target.files ? e.target.files[0] : null);
                            handleFileChange(e);
                          }}
                        />
                      </label>
                    </Button>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isPending || !formState.isValid}>
                {isPending ? <Loader2 className="animate-spin" /> : <Upload />}
                Upload Image
            </Button>
        </div>
      </form>
    </Form>
  )
}

type MyShopFormProps = {
  shop: Shop | null;
  apiKey: string;
};

export function MyShopForm({ shop, apiKey }: MyShopFormProps) {
  const [state, dispatch, isPending] = useActionState(saveShop, { status: '', message: '' });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();

  const initialCenter =
    shop?.latitude && shop?.longitude
      ? { lat: shop.latitude, lng: shop.longitude }
      : { lat: 5.6037, lng: -0.1870 }; // Default to Accra
  
  const [location, setLocation] = useState(initialCenter);

  const form = useForm<z.infer<typeof shopDetailsSchema>>({
    resolver: zodResolver(shopDetailsSchema),
    defaultValues: {
      shop_name: shop?.shop_name || '',
      description: shop?.description || '',
      category: shop?.category || '',
      latitude: shop?.latitude || undefined,
      longitude: shop?.longitude || undefined,
    },
  });
  
  useEffect(() => {
    if (state.status) {
      toast({
        title: state.status === 'success' ? 'Success!' : 'Error',
        description: state.message as string,
        variant: state.status === 'error' ? 'destructive' : 'default',
      });
      if (state.status === 'success') {
          form.reset(form.getValues()); // Mark form as not dirty
      }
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
  
  return (
    <Card>
      <CardHeader>
          <CardTitle>{shop ? 'Edit Your Shop Details' : 'Create Your Shop'}</CardTitle>
          <CardDescription>
          {shop ? 'Update the details for your shop. Image is handled separately.' : 'Fill out the form to get your shop listed.'}
          </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {shop && (
                <div className="space-y-6">
                    <ShopImageForm shop={shop}/>
                </div>
            )}
            <div className="space-y-6">
                <Form {...form}>
                    <form action={dispatch} className="space-y-6">
                        {shop?.id && <input type="hidden" name="shop_id" value={shop.id} />}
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
                        <div className="pt-4">
                            <Button type="submit" disabled={isPending || !form.formState.isDirty}>
                                {isPending ? <Loader2 className="animate-spin" /> : shop ? 'Save Details' : 'Create Shop'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
