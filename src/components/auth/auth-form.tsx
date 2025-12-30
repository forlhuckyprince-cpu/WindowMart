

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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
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
import { login, signup } from '@/lib/actions/auth';
import { APP_NAME } from '@/lib/constants';
import { Eye, EyeOff, Loader2, Mail, Lock, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { CheckCircle } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';

const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z
    .string()
    .min(1, { message: 'Password is required.' }),
});

const signupFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters.' }),
  terms: z.boolean().refine(value => value === true, {
    message: 'You must accept the terms and conditions.',
  }),
});


type AuthFormProps = {
  mode: 'login' | 'signup';
  error?: string;
};

export function AuthForm({ mode, error }: AuthFormProps) {
  const formAction = mode === 'login' ? login : signup;
  const [state, dispatch, isPending] = useActionState(formAction, { status: '', message: '' });
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const formSchema = mode === 'login' ? loginFormSchema : signupFormSchema;

  useEffect(() => {
    if (state?.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: state.message,
      });
    }
  }, [state, toast]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      ...(mode === 'signup' && { terms: false }),
    },
  });
  
  if (state?.status === 'success' && mode === 'signup') {
    return (
       <Card className="w-full max-w-md shadow-2xl backdrop-blur-sm bg-card/80">
          <CardHeader>
            <CardTitle className="text-center">Check your inbox!</CardTitle>
          </CardHeader>
          <CardContent>
            <Alert variant="default" className="border-green-500 bg-green-50 text-green-800">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertTitle>Success!</AlertTitle>
                <AlertDescription>
                    {state.message}
                </AlertDescription>
            </Alert>
          </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md shadow-2xl backdrop-blur-sm bg-card/80 border-black/10">
      <CardHeader className="text-center space-y-2">
        <h1 className="text-2xl md:text-3xl font-headline font-bold text-foreground">
            <span className="w-fancy-letter">W</span>indow<span className="m-fancy-letter">M</span>art
        </h1>
        <CardTitle className="text-xl font-bold tracking-tight">
          {mode === 'login' ? `Welcome Back` : 'Create an Account'}
        </CardTitle>
        <CardDescription>
          {mode === 'login'
            ? 'Sign in to discover local shops and products.'
            : 'Get started by creating your account.'}
        </CardDescription>
      </CardHeader>
      
        <Form {...form}>
          <form action={dispatch}>
            <CardContent className="space-y-4">
               {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <div className="relative">
                       <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                       <FormControl>
                        <Input placeholder="you@example.com" {...field} className="pl-10 placeholder:text-center" />
                      </FormControl>
                    </div>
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
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <FormControl>
                        <Input 
                          type={showPassword ? 'text' : 'password'} 
                          placeholder="••••••••••" 
                          {...field}
                          className="pl-10"
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {mode === 'signup' && (
                <FormField
                    control={form.control}
                    name="terms"
                    render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          name={field.name}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the terms and conditions
                        </FormLabel>
                        <FormDescription>
                          You agree to our{' '}
                          <Link href="/terms" className="underline hover:text-primary">
                            Terms of Service
                          </Link>{' '}
                          and{' '}
                          <Link href="/privacy" className="underline hover:text-primary">
                            Privacy Policy
                          </Link>
                          .
                        </FormDescription>
                         <FormMessage />
                      </div>
                    </FormItem>
                    )}
                />
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full" disabled={isPending}>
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
        <div className="px-6 pb-6 text-center text-sm text-muted-foreground">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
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
        </div>
    </Card>
  );
}
