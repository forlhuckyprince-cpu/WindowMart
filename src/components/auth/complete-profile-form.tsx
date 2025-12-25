
'use client';

import { useForm, useWatch } from 'react-hook-form';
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { completeProfile } from '@/lib/actions/auth';
import { Loader2, LocateFixed } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { LocationPicker } from '../shared/location-picker';
import { useLocation } from '@/hooks/use-location';

const formSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters.").max(20, "Username cannot be more than 20 characters."),
  role: z.enum(['consumer', 'retailer', 'wholesaler'], {
    required_error: "You need to select a role."
  }),
  phone: z.string().optional(),
  public_email: z.string().email({ message: "Please enter a valid email."}).optional().or(z.literal('')),
  default_latitude: z.coerce.number().optional(),
  default_longitude: z.coerce.number().optional(),
}).refine(data => {
    if ((data.role === 'retailer' || data.role === 'wholesaler') && !data.phone) {
        return false;
    }
    return true;
}, {
    message: 'Phone number is required for sellers.',
    path: ['phone'],
});

export function CompleteProfileForm() {
  const [state, dispatch, isPending] = useActionState(completeProfile, { status: '', message: '' });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();

  const [location, setLocation] = useState({ lat: 5.603717, lng: -0.186964 }); // Default to Accra

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      role: 'consumer',
      phone: '',
      public_email: '',
      default_latitude: undefined,
      default_longitude: undefined,
    },
  });

  const role = useWatch({
      control: form.control,
      name: 'role',
  });
  
  const isSeller = role === 'retailer' || role === 'wholesaler';
  
  const handleLocationChange = (lat: number, lng: number) => {
    setLocation({ lat, lng });
    form.setValue('default_latitude', lat);
    form.setValue('default_longitude', lng);
  };

  const handleGetCurrentLocation = () => {
    getLocation({
        onSuccess: (position) => {
            handleLocationChange(position.coords.latitude, position.coords.longitude);
            toast({ title: 'Location Updated', description: 'Your default location has been set to your current position.'});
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
  
  useEffect(() => {
    if (state?.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: state.message,
      });
    }
  }, [state, toast]);

  return (
    <Card className="w-full max-w-lg shadow-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          One Last Step!
        </CardTitle>
        <CardDescription>
          To complete your profile, please tell us who you are.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form action={dispatch}>
          <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                            <Input placeholder="your_username" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                        <FormLabel>I am a...</FormLabel>
                        <FormControl>
                            <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                            name="role"
                            >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                <RadioGroupItem value="consumer" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                Consumer
                                </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                <RadioGroupItem value="retailer" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                Retailer
                                </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                <RadioGroupItem value="wholesaler" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                Wholesaler
                                </FormLabel>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    {isSeller && (
                        <>
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Phone Number</FormLabel>
                                    <FormControl>
                                    <Input placeholder="e.g., 024 123 4567" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="public_email"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Public Contact Email (Optional)</FormLabel>
                                    <FormControl>
                                    <Input placeholder="contact@yourshop.com" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </>
                    )}
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <div>
                            <FormLabel>My Default Location</FormLabel>
                            <FormDescription>
                                Set a location for distance-based searches.
                            </FormDescription>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={handleGetCurrentLocation} disabled={locationLoading}>
                            {locationLoading ? <Loader2 className="animate-spin" /> : <LocateFixed />}
                            Use Current Location
                        </Button>
                    </div>
                    <Card className="h-64 overflow-hidden">
                        <LocationPicker 
                            apiKey={process.env.NEXT_PUBLIC_MAPTILER_API_KEY || ''}
                            center={location}
                            onLocationChange={handleLocationChange}
                        />
                    </Card>
                    <FormField control={form.control} name="default_latitude" render={({ field }) => <input type="hidden" {...field} />} />
                    <FormField control={form.control} name="default_longitude" render={({ field }) => <input type="hidden" {...field} />} />
                </div>
              </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              {isPending ? 'Saving...' : 'Complete Profile'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
