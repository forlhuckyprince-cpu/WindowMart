
'use client';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useActionState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '../ui/input';

const formSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters.").max(20, "Username cannot be more than 20 characters."),
  role: z.enum(['consumer', 'retailer', 'wholesaler'], {
    required_error: "You need to select a role."
  }),
  phone: z.string().optional(),
  public_email: z.string().email({ message: "Please enter a valid email."}).optional().or(z.literal('')),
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

  useEffect(() => {
    if (state?.status === 'error') {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: state.message,
      });
    }
  }, [state, toast]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      role: 'consumer',
      phone: '',
      public_email: '',
    },
  });

  const role = useWatch({
      control: form.control,
      name: 'role',
  });
  
  const isSeller = role === 'retailer' || role === 'wholesaler';

  return (
    <Card className="w-full max-w-md shadow-2xl">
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
