
'use client';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useActionState, useState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { login, signup, uploadAvatar } from '@/lib/actions/auth';
import { signupSchema } from '@/lib/types';
import { APP_NAME } from '@/lib/constants';
import { Eye, EyeOff, Loader2, Upload, User as UserIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';


const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z
    .string()
    .min(1, { message: 'Password is required.' }),
});


type AuthFormProps = {
  mode: 'login' | 'signup';
};

export function AuthForm({ mode }: AuthFormProps) {
  const formAction = mode === 'login' ? login : signup;
  const [state, dispatch, isPending] = useActionState(formAction, { status: '', message: '' });
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const formSchema = mode === 'login' ? loginFormSchema : signupSchema;

  useEffect(() => {
    if (state?.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: state.message,
      });
    } else if (state?.status === 'success' && mode === 'signup') {
        router.push(`/login?message=${encodeURIComponent(state.message)}`);
    }
  }, [state, toast, router, mode]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: mode === 'login' ? {
      email: '',
      password: '',
    } : {
      username: '',
      email: '',
      password: '',
      role: 'consumer',
      phone: '',
      public_email: '',
      avatar_url: '',
    },
  });

  const role = useWatch({
      control: form.control,
      name: 'role',
  });
  
  const isSeller = role === 'retailer' || role === 'wholesaler';

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    
    const result = await uploadAvatar(formData);

    if (result.status === 'success' && result.url) {
        form.setValue('avatar_url', result.url);
        setImagePreview(result.url);
        toast({ title: 'Avatar Ready', description: 'Avatar will be saved upon signup.' });
    } else {
        toast({ variant: 'destructive', title: 'Upload Failed', description: result.message });
    }
    setIsUploading(false);
  }

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    const formData = new FormData();
    for (const key in data) {
        formData.append(key, (data as any)[key]);
    }
    dispatch(formData);
  }

  return (
    <Card className="w-full max-w-md shadow-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold tracking-tight">
          {mode === 'login' ? `Welcome to ${APP_NAME}` : 'Create an Account'}
        </CardTitle>
        <CardDescription>
          {mode === 'login'
            ? 'Sign in to discover local shops and products.'
            : 'Get started by creating your account.'}
        </CardDescription>
      </CardHeader>
      
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              {mode === 'signup' && (
                  <>
                    <div className="space-y-2 flex flex-col items-center">
                        <FormLabel>Profile Picture (Optional)</FormLabel>
                        <div className="relative">
                            <Avatar className="h-24 w-24 border-2 border-primary">
                                <AvatarImage src={imagePreview ?? undefined} />
                                <AvatarFallback className="bg-muted">
                                    <UserIcon className="h-10 w-10 text-muted-foreground" />
                                </AvatarFallback>
                            </Avatar>
                            <Button type="button" size="icon" className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full" asChild>
                                <label htmlFor="avatar-upload" className="cursor-pointer">
                                    {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4"/>}
                                </label>
                            </Button>
                        </div>
                        <input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="sr-only"
                            disabled={isUploading}
                        />
                         <FormField control={form.control} name="avatar_url" render={({ field }) => <input type="hidden" {...field} />} />
                    </div>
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
                  </>
              )}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="you@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input 
                          type={showPassword ? 'text' : 'password'} 
                          placeholder="••••••••" 
                          {...field} 
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                     {mode === 'signup' && <FormDescription>Password must be at least 6 characters.</FormDescription>}
                    <FormMessage />
                  </FormItem>
                )}
              />
              {mode === 'signup' && (
                <>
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
                </>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full" disabled={isPending || isUploading}>
                {isPending && <Loader2 className="animate-spin" />}
                {isPending
                  ? 'Processing...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Sign Up'}
              </Button>
            </CardFooter>
          </form>
        </Form>
        <div className="px-6 pb-6 flex flex-col gap-4">
            <p className="text-center text-sm text-muted-foreground">
              {mode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <Link href="/signup" className="font-semibold text-primary hover:underline">
                    Sign up
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    Sign in
                  </Link>
                </>
              )}
            </p>
        </div>
    </Card>
  );
}
