
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Loader2, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Shop } from '@/lib/types';
import { upsertShop } from '@/lib/actions/shop';
import { LocationPicker } from '../shared/location-picker';
import { useLocation } from '@/hooks/use-location';

const formSchema = z.object({
  id: z.string().optional(),
  shop_name: z.string().min(3, { message: 'Shop name must be at least 3 characters.' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters.' }),
  category: z.string().min(2, { message: 'Category must be at least 2 characters.' }),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

type MyShopFormProps = {
  shop: Shop | null;
  apiKey: string;
};

export function MyShopForm({ shop, apiKey }: MyShopFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const userLocation = useLocation();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: shop?.id || undefined,
      shop_name: shop?.shop_name || '',
      description: shop?.description || '',
      category: shop?.category || '',
      latitude: shop?.latitude || userLocation.latitude || 0,
      longitude: shop?.longitude || userLocation.longitude || 0,
    },
  });

  // When user location is available, update form if not already set by shop data
  useEffect(() => {
    if (userLocation.latitude && userLocation.longitude && !shop?.latitude) {
      form.setValue('latitude', userLocation.latitude);
      form.setValue('longitude', userLocation.longitude);
    }
  }, [userLocation, shop, form]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    const result = await upsertShop(values);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Error saving shop',
        description: result.error.message,
      });
    } else {
      toast({
        title: shop ? 'Shop Updated' : 'Shop Created',
        description: `${values.shop_name} has been saved successfully.`,
      });
      router.push('/dashboard');
      router.refresh();
    }

    setIsSubmitting(false);
  };
  
  const handleLocationChange = (lat: number, lng: number) => {
    form.setValue('latitude', lat);
    form.setValue('longitude', lng);
  }

  const title = shop ? 'Manage Your Shop' : 'Create Your Shop';
  const description = shop
    ? 'Update your shop details and location.'
    : 'Fill out the form to get your shop listed on the platform.';

  return (
    <Card className="w-full shadow-lg">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="shop_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shop Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., The Corner Store" {...field} />
                    </FormControl>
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
                      <Textarea placeholder="Describe what makes your shop special..." {...field} />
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
                      <Input placeholder="e.g., Grocery, Electronics, Clothing" {...field} />
                    </FormControl>
                     <FormMessage />
                  </FormItem>
                )}
              />
            </div>
             <div className="space-y-4">
                 <FormLabel>Shop Location</FormLabel>
                 <CardDescription>Click on the map to set your shop's pin.</CardDescription>
                 {userLocation.loading ? (
                    <div className="h-80 w-full flex items-center justify-center bg-muted rounded-lg">
                        <Loader2 className="animate-spin"/>
                    </div>
                 ) : (
                    <div className="h-80 w-full rounded-lg overflow-hidden border">
                        <LocationPicker
                            apiKey={apiKey}
                            initialCenter={{
                                lat: form.getValues('latitude'),
                                lng: form.getValues('longitude'),
                            }}
                            onLocationChange={handleLocationChange}
                        />
                    </div>
                 )}
                 <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>
                       Lat: {form.watch('latitude').toFixed(4)}, Lon: {form.watch('longitude').toFixed(4)}
                    </span>
                 </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
