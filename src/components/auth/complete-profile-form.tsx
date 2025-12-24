'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useActionState } from 'react';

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
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Loader2, Terminal } from 'lucide-react';

const formSchema = z.object({
  role: z.enum(['consumer', 'retailer', 'wholesaler'], {
    required_error: "You need to select a role."
  }),
});

export function CompleteProfileForm() {
  const [state, dispatch] = useActionState(completeProfile, { message: '' });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      role: undefined,
    },
  });

  const { isSubmitting } = form.formState;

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
             {state?.message && (
                <Alert variant="destructive">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Heads up!</AlertTitle>
                  <AlertDescription>{state.message}</AlertDescription>
                </Alert>
              )}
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
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting ? 'Saving...' : 'Complete Profile'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
