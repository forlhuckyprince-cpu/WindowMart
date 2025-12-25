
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
import { Loader2, LocateFixed, User, ShoppingBag, Building } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '../ui/input';
import { LocationPicker } from '../shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';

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

const roles = [
    { id: 'consumer', icon: User, title: 'Consumer', description: 'I want to discover and buy products.' },
    { id: 'retailer', icon: ShoppingBag, title: 'Retailer', description: 'I want to sell products to customers.' },
    { id: 'wholesaler', icon: Building, title: 'Wholesaler', description: 'I want to sell products in bulk to businesses.' },
];

export function CompleteProfileForm() {
  const [state, dispatch, isPending] = useActionState(completeProfile, { status: '', message: '' });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();

  const [location, setLocation] = useState({ lat: 5.603717, lng: -0.186964 }); // Default to Accra

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      role: undefined,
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
    <Card className="w-full max-w-lg shadow-2xl backdrop-blur-sm bg-card/80 border-black/10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          One Last Step!
        </CardTitle>
        <CardDescription>
          Complete your profile to personalize your experience.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form action={dispatch}>
          <CardContent className="space-y-6">
                <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>What should we call you?</FormLabel>
                        <FormControl>
                        <Input placeholder="Your username" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                
                <Separator />

                <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                    <FormItem className="space-y-3">
                    <FormLabel>How will you be using WindowMart?</FormLabel>
                    <FormControl>
                        <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="grid grid-cols-1 md:grid-cols-3 gap-4"
                        name="role"
                        >
                        {roles.map((r) => (
                           <FormItem key={r.id} className="flex-1">
                                <FormControl>
                                <RadioGroupItem value={r.id} className="sr-only" />
                                </FormControl>
                                <FormLabel
                                    className={cn(
                                        "flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors",
                                        field.value === r.id && "border-primary"
                                    )}
                                >
                                    <r.icon className={cn("h-8 w-8 mb-2", field.value === r.id ? "text-primary" : "text-muted-foreground")} />
                                    <span className="font-bold text-center">{r.title}</span>
                                    <p className="text-xs text-center text-muted-foreground mt-1">{r.description}</p>
                                </FormLabel>
                            </FormItem>
                        ))}
                        </RadioGroup>
                    </FormControl>
                    <FormMessage className="text-center" />
                    </FormItem>
                )}
                />

                {isSeller && (
                    <div className="space-y-4 pt-4 border-t">
                        <h3 className="text-lg font-medium text-center">Seller Information</h3>
                        <p className="text-sm text-muted-foreground text-center">This information will be displayed on your shop page.</p>
                        <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Contact Phone Number</FormLabel>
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
                    </div>
                )}
                
                <Separator />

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
                    <Card className="h-64 overflow-hidden rounded-xl">
                        <LocationPicker 
                            apiKey={process.env.NEXT_PUBLIC_MAPTILER_API_KEY || ''}
                            center={location}
                            onLocationChange={handleLocationChange}
                        />
                    </Card>
                    <FormField control={form.control} name="default_latitude" render={({ field }) => <input type="hidden" {...field} />} />
                    <FormField control={form.control} name="default_longitude" render={({ field }) => <input type="hidden" {...field} />} />
                </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              {isPending ? 'Saving...' : 'Complete Profile & Continue'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
