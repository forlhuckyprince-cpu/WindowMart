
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { updateProfile, updateAvatar, logout } from '@/lib/actions/auth';
import { Profile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Upload, User as UserIcon, Building, LogOut } from 'lucide-react';
import { LocationPicker } from '@/components/shared/location-picker';
import { useLocation } from '@/hooks/use-location';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from '../ui/label';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const profileSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters long').max(20, 'Username must be 20 characters or less.'),
  default_latitude: z.coerce.number().optional(),
  default_longitude: z.coerce.number().optional(),
});

function AvatarForm({ profile }: { profile: Profile }) {
  const { toast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(profile.avatar_url);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, startUploading] = useTransition();
  const router = useRouter();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };
  
  const handleUpload = async () => {
    if (!selectedFile) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please select an image file first.' });
        return;
    }
    
    startUploading(async () => {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in.' });
            return;
        }

        const fileExt = selectedFile.name.split('.').pop();
        const filePath = `${user.id}/avatar.${fileExt}`;

        const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, selectedFile, { upsert: true });

        if (uploadError) {
            toast({ variant: 'destructive', title: 'Upload Error', description: uploadError.message });
            return;
        }
        
        const { data: urlData } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);
            
        const publicUrl = `${urlData.publicUrl}?t=${new Date().getTime()}`;

        const result = await updateAvatar(publicUrl);
        
        if (result.status === 'success') {
            toast({ title: 'Success!', description: result.message as string });
            setSelectedFile(null); // Reset file input state
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message as string });
        }
    });
  }

  return (
    <div className="space-y-4">
        <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border-2 border-primary">
                <AvatarImage src={imagePreview ?? undefined} alt={profile.username ?? ''} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                {profile.username ? profile.username.charAt(0).toUpperCase() : <UserIcon />}
                </AvatarFallback>
            </Avatar>
            
            <div className="flex flex-col gap-2">
                 <Button type="button" variant="outline" asChild>
                    <label htmlFor="avatar-upload" className="cursor-pointer">
                        Choose Image
                        <Input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={handleFileChange}
                            disabled={isUploading}
                        />
                    </label>
                </Button>
            
                <Button type="button" onClick={handleUpload} disabled={isUploading || !selectedFile}>
                    {isUploading ? <Loader2 className="animate-spin" /> : <Upload />}
                    Upload Picture
                </Button>
            </div>
        </div>
    </div>
  )
}

type MyProfileFormProps = {
  profile: Profile;
  apiKey: string;
};

export function MyProfileForm({ profile, apiKey }: MyProfileFormProps) {
  const [state, dispatch, isPending] = useActionState(updateProfile, { status: '', message: '' });
  const { toast } = useToast();
  const { getLocation, loading: locationLoading } = useLocation();

  const isSeller = profile.role === 'retailer' || profile.role === 'wholesaler';

  const initialCenter =
    profile?.default_latitude && profile?.default_longitude
      ? { lat: profile.default_latitude, lng: profile.default_longitude }
      : { lat: 5.6037, lng: -0.1870 }; // Default to Accra
  
  const [location, setLocation] = useState(initialCenter);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: profile?.username || '',
      default_latitude: profile?.default_latitude || undefined,
      default_longitude: profile?.default_longitude || undefined,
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
    form.setValue('default_latitude', lat);
    form.setValue('default_longitude', lng);
  };

  const handleGetCurrentLocation = () => {
    getLocation({
        onSuccess: (position) => {
            handleLocationChange(position.coords.latitude, position.coords.longitude);
            toast({ title: 'Location Updated', description: 'Your default location has been set to your current position.'});
        },
        onError: (error, tryAgain) => {
            toast({
                variant: 'destructive',
                title: 'Location Error',
                description: `Could not get your location: ${error.message}`,
                action: <Button onClick={tryAgain}>Try Again</Button>
            });
        }
    })
  }
  
  return (
    <>
    <Card className="mb-6">
       <CardHeader>
          <CardTitle>My Profile</CardTitle>
          <CardDescription>
              Update your public profile information.
          </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-8">
            <div className="space-y-2">
                <Label>Profile Picture</Label>
                <AvatarForm profile={profile} />
            </div>
            
            <Form {...form}>
                <form action={dispatch} className="space-y-8">
                    <div className="space-y-6">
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

                        <div className="space-y-2">
                             <div className="flex justify-between items-center">
                                <div>
                                    <FormLabel>My Default Location</FormLabel>
                                    <FormDescription>
                                        Set a default location for distance-based searches.
                                    </FormDescription>
                                </div>
                                <Button type="button" variant="outline" size="sm" onClick={handleGetCurrentLocation} disabled={locationLoading}>
                                    {locationLoading ? <Loader2 className="animate-spin" /> : <LocateFixed />}
                                    Use Current Location
                                </Button>
                             </div>
                             <Card className="h-64 overflow-hidden">
                                <LocationPicker 
                                    apiKey={apiKey}
                                    center={location}
                                    onLocationChange={handleLocationChange}
                                />
                             </Card>
                             <FormField control={form.control} name="default_latitude" render={({ field }) => <input type="hidden" {...field} />} />
                             <FormField control={form.control} name="default_longitude" render={({ field }) => <input type="hidden" {...field} />} />
                        </div>
                    </div>
                     <Button type="submit" disabled={isPending}>
                        {isPending ? <Loader2 className="animate-spin" /> : 'Save Changes'}
                    </Button>
                </form>
            </Form>
        </div>
      </CardContent>
    </Card>

    <Card>
        <CardHeader>
            <CardTitle>Account Actions</CardTitle>
            <CardDescription>Manage your account and shop.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
             {isSeller && (
                <Button asChild variant="outline">
                    <Link href="/home/my-shop">
                        <Building className="mr-2 h-4 w-4" />
                        <span>Manage My Shop</span>
                    </Link>
                </Button>
             )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                    <LogOut className="mr-2 h-4 w-4" /> Log Out
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure you want to log out?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You can always log back in at any time.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <form action={logout}>
                     <AlertDialogAction type="submit">Continue</AlertDialogAction>
                  </form>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </CardContent>
    </Card>
    </>
  );
}
