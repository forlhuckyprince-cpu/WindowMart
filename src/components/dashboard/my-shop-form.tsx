
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useActionState, useEffect, useState, useTransition } from 'react';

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
import { saveShop, uploadShopImage } from '@/lib/actions/shop';
import { Shop } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Upload } from 'lucide-react';
import { LocationPicker } from '@/components/shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';


const shopDetailsSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  image_url: z.string().url('An image is required.').min(1, 'An image is required.'),
  shop_id: z.string().optional(),
});


type MyShopFormProps = {
  shop: Shop | null;
  apiKey: string;
};

export function MyShopForm({ shop: initialShop, apiKey }: MyShopFormProps) {
  const [state, dispatch] = useActionState(saveShop, { status: '', message: '', data: null });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();
  const [shop, setShop] = useState(initialShop);
  const [isUploading, startUploading] = useTransition();

  const [imagePreview, setImagePreview] = useState<string | null>(initialShop?.image_url || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const router = useRouter();

  const initialCenter =
    shop?.latitude && shop?.longitude
      ? { lat: shop.latitude, lng: shop.longitude }
      : { lat: 5.6037, lng: -0.1870 }; // Default to Accra
  
  const [location, setLocation] = useState(initialCenter);

  const form = useForm<z.infer<typeof shopDetailsSchema>>({
    resolver: zodResolver(shopDetailsSchema),
    defaultValues: {
      shop_name: shop?.shop_name && shop.shop_name !== 'New Shop (temp)' ? shop.shop_name : '',
      description: shop?.description || '',
      category: shop?.category || '',
      latitude: shop?.latitude || undefined,
      longitude: shop?.longitude || undefined,
      shop_id: shop?.id || undefined,
      image_url: shop?.image_url || '',
    },
  });
  
  useEffect(() => {
    if (state.status) {
      toast({
        title: state.status === 'success' ? 'Success!' : 'Error',
        description: state.message as string,
        variant: state.status === 'error' ? 'destructive' : 'default',
      });
      if (state.status === 'success' && state.data) {
          form.reset(form.getValues());
          setShop(state.data as Shop);
          router.refresh();
      }
    }
  }, [state, toast, form, router]);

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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleImageUpload = () => {
    if (!selectedFile) {
        toast({ variant: 'destructive', title: 'No Image Selected', description: 'Please choose an image file first.' });
        return;
    }

    startUploading(async () => {
        const formData = new FormData();
        formData.append('image', selectedFile);
        if (shop?.id) {
            formData.append('shop_id', shop.id);
        }
        
        const result = await uploadShopImage(formData);

        if (result.status === 'success' && result.imageUrl && result.shopId) {
            toast({ title: 'Success!', description: result.message });
            form.setValue('image_url', result.imageUrl, { shouldDirty: true });
            form.setValue('shop_id', result.shopId, { shouldDirty: true });
            if (!shop) {
                // If it was a new shop, we now have an ID and a shell record.
                setShop({
                    id: result.shopId,
                    owner_id: '', // Not strictly needed on client
                    created_at: new Date().toISOString(),
                    shop_name: 'New Shop (temp)',
                    description: null,
                    category: null,
                    latitude: null,
                    longitude: null,
                    image_url: result.imageUrl,
                });
            } else {
                 setShop(prev => prev ? {...prev, image_url: result.imageUrl} : null);
            }
            setImagePreview(result.imageUrl);
            setSelectedFile(null);
        } else {
            toast({ variant: 'destructive', title: 'Upload Failed', description: result.message });
        }
    });
  }
  
  const isSaveDisabled = isUploading || state.status === 'pending' || !form.formState.isDirty || !form.getValues('image_url');
  
  return (
    <Card>
      <Form {...form}>
        <form action={dispatch}>
            <CardHeader>
                <CardTitle>{shop ? 'Edit Your Shop' : 'Create Your Shop'}</CardTitle>
                <CardDescription>
                Provide the details for your shop so customers can find you.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <FormItem>
                            <FormLabel>Shop Image</FormLabel>
                             <Alert>
                                <AlertTitle>Step 1: Upload an Image</AlertTitle>
                                <AlertDescription>
                                    Choose an image and click "Upload Image". This is required before saving.
                                </AlertDescription>
                            </Alert>
                            <div className="mt-2 aspect-video w-full relative bg-muted rounded-lg flex items-center justify-center">
                                {imagePreview ? (
                                <Image src={imagePreview} alt="Shop preview" fill className="object-cover rounded-lg" />
                                ) : (
                                <div className="text-muted-foreground text-sm p-4 text-center">Your shop image will appear here.</div>
                                )}
                            </div>
                        </FormItem>
                         <div className="flex gap-2">
                             <Button type="button" variant="outline" asChild className="flex-1">
                                <label htmlFor="shop-image-upload" className="cursor-pointer">
                                    Choose Image
                                    <Input
                                        id="shop-image-upload"
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={handleFileChange}
                                        disabled={isUploading}
                                    />
                                </label>
                            </Button>
                             <Button type="button" onClick={handleImageUpload} disabled={isUploading || !selectedFile} className="flex-1">
                                {isUploading ? <Loader2 className="animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                                {isUploading ? 'Uploading...' : 'Upload Image'}
                            </Button>
                         </div>
                         <FormField control={form.control} name="image_url" render={({ field }) => <input type="hidden" {...field} />} />
                    </div>
                    <div className="space-y-6">
                         <Alert>
                            <AlertTitle>Step 2: Fill Details</AlertTitle>
                            <AlertDescription>
                                Complete your shop's information and location.
                            </AlertDescription>
                        </Alert>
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
                    <div className="md:col-span-2 space-y-2">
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
                 {form.getValues('shop_id') && <input type="hidden" name="shop_id" value={form.getValues('shop_id')} />}
            </CardContent>
            <CardFooter>
                <Button type="submit" disabled={isSaveDisabled}>
                    {state.status === 'pending' ? <Loader2 className="animate-spin" /> : shop?.shop_name === 'New Shop (temp)' ? 'Create Shop' : 'Save Changes'}
                </Button>
                 {isSaveDisabled && !form.getValues('image_url') && (
                    <p className="text-sm text-destructive ml-4">Please upload an image before creating your shop.</p>
                 )}
            </CardFooter>
        </form>
    </Form>
    </Card>
  );
}
