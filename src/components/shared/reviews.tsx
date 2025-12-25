'use client';

import { useState, useEffect, useTransition } from 'react';
import { useActionState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Star, User as UserIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { ShopWithDetails, ReviewWithAuthor } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { submitReview } from '@/lib/actions/reviews';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';

const reviewSchema = z.object({
  rating: z.coerce.number().min(1, 'Rating is required').max(5),
  comment: z.string().optional(),
});

type ReviewsProps = {
  shop: ShopWithDetails;
  user: User | null;
};

function ReviewForm({ shopId, onReviewSubmitted }: { shopId: string, onReviewSubmitted: () => void }) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [state, dispatch] = useActionState(submitReview, { status: '', message: '' });
  const [hoveredRating, setHoveredRating] = useState(0);

  const form = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: '' },
  });

  const currentRating = form.watch('rating');

  useEffect(() => {
    if (state.status === 'success') {
      toast({ title: 'Success!', description: state.message as string });
      form.reset({ rating: 0, comment: '' });
      onReviewSubmitted();
    } else if (state.status === 'error') {
      toast({ variant: 'destructive', title: 'Error', description: state.message as string });
    }
  }, [state, toast, form, onReviewSubmitted]);
  
  const handleFormSubmit = (data: z.infer<typeof reviewSchema>) => {
    startTransition(() => {
        const formData = new FormData();
        formData.append('shop_id', shopId);
        formData.append('rating', data.rating.toString());
        formData.append('comment', data.comment || '');
        dispatch(formData);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leave a Review</CardTitle>
        <CardDescription>Share your experience with this shop.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Rating</FormLabel>
                  <FormControl>
                    <div>
                        <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                            key={star}
                            className={cn(
                                'h-8 w-8 cursor-pointer transition-colors',
                                (hoveredRating >= star || currentRating >= star)
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-300'
                            )}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                            onClick={() => field.onChange(star)}
                            />
                        ))}
                        </div>
                        <input type="hidden" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Comment (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Tell us more about your experience..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isPending ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function ReviewItem({ review }: { review: ReviewWithAuthor }) {
    const author = review.profiles;
    return (
        <div className="flex gap-4 border-b py-4 last:border-b-0">
            <Avatar>
                <AvatarImage src={author?.avatar_url ?? undefined} />
                <AvatarFallback>
                    {author?.username ? author.username.charAt(0).toUpperCase() : <UserIcon />}
                </AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <div className="flex justify-between items-center">
                    <p className="font-semibold">{author?.username || 'Anonymous'}</p>
                    <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
                    </p>
                </div>
                 <div className="flex items-center gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map(star => (
                        <Star key={star} className={cn('h-4 w-4', star <= review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} />
                    ))}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>
            </div>
        </div>
    )
}

export function Reviews({ shop, user }: ReviewsProps) {
  const [showForm, setShowForm] = useState(false);
  
  const hasUserReviewed = user && shop.reviews.some(review => review.user_id === user.id);
  const canLeaveReview = user && user.id !== shop.owner_id && !hasUserReviewed;

  const averageRating = shop.reviews.length > 0
    ? shop.reviews.reduce((acc, review) => acc + review.rating, 0) / shop.reviews.length
    : 0;
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Reviews ({shop.reviews.length})</h2>
        {canLeaveReview && (
          <Button onClick={() => setShowForm(!showForm)} variant={showForm ? 'outline' : 'default'}>
            {showForm ? 'Cancel' : 'Leave a Review'}
          </Button>
        )}
      </div>

      {shop.reviews.length > 0 && (
         <div className="flex items-center gap-2">
            <p className="text-2xl font-bold">{averageRating.toFixed(1)}</p>
            <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map(star => (
                    <Star key={star} className={cn('h-5 w-5', star <= Math.round(averageRating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} />
                ))}
            </div>
            <p className="text-sm text-muted-foreground">based on {shop.reviews.length} reviews</p>
        </div>
      )}

      {showForm && <ReviewForm shopId={shop.id} onReviewSubmitted={() => setShowForm(false)} />}
      
      {shop.reviews.length > 0 ? (
        <Card>
            <CardContent className="p-6">
                <div className="space-y-4">
                    {shop.reviews
                        .sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map(review => <ReviewItem key={review.id} review={review} />)
                    }
                </div>
            </CardContent>
        </Card>
      ) : (
        !showForm && (
            <div className="text-center text-muted-foreground py-8">
                <p>No reviews yet. Be the first to share your experience!</p>
            </div>
        )
      )}
    </div>
  );
}
