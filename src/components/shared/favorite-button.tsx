'use client';

import { useState, useTransition } from 'react';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toggleFavorite } from '@/lib/actions/favorites';
import { toast } from '@/hooks/use-toast';
import { User } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';

type FavoriteButtonProps = {
  shopId: string;
  isFavorited: boolean;
  user: User | null;
};

export function FavoriteButton({ shopId, isFavorited, user }: FavoriteButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [optimisticFavorited, setOptimisticFavorited] = useState(isFavorited);
  const router = useRouter();

  const handleFavorite = async () => {
    if (!user) {
      router.push(`/login?next=/shop/${shopId}`);
      return;
    }

    startTransition(async () => {
      setOptimisticFavorited(!optimisticFavorited);
      const result = await toggleFavorite(shopId, optimisticFavorited);
      if (result.status === 'error') {
        setOptimisticFavorited(optimisticFavorited); // Revert on error
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.message,
        });
      }
    });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative h-10 w-10 rounded-full bg-background/70 hover:bg-background"
      onClick={handleFavorite}
      disabled={isPending}
      aria-label={optimisticFavorited ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Heart
        className={cn(
          'h-6 w-6 text-primary transition-all duration-300',
          optimisticFavorited ? 'fill-primary' : 'fill-transparent'
        )}
      />
    </Button>
  );
}
