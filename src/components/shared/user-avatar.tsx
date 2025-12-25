
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon, Loader2, Image as ImageIcon } from 'lucide-react';
import { useState, useTransition } from 'react';
import { updateAvatar } from '@/lib/actions/auth';
import { useToast } from '@/hooks/use-toast';
import { User } from '@supabase/supabase-js';
import { Profile } from '@/lib/types';
import { useRouter } from 'next/navigation';

interface UserAvatarProps {
  user: User;
  profile: Profile | null;
}

export function UserAvatar({ user, profile }: UserAvatarProps) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const getInitials = (email: string) => {
    return email?.charAt(0).toUpperCase() || '?';
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    startTransition(async () => {
      const result = await updateAvatar(formData);
      if (result?.status === 'success') {
        toast({ title: 'Success!', description: result.message });
        // Force a router refresh to get the new image URL from the server
        router.refresh();
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.message,
        });
      }
    });
  };
  
  const avatarUrl = profile?.avatar_url;

  return (
    <div className="relative group">
      <Avatar className="h-10 w-10 border-2 border-primary">
        <AvatarImage src={avatarUrl ?? undefined} key={avatarUrl} alt="User avatar" />
        <AvatarFallback className="bg-primary text-primary-foreground">
          {user.email ? getInitials(user.email) : <UserIcon />}
        </AvatarFallback>
      </Avatar>
      <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
        {isPending ? (
            <Loader2 className="animate-spin text-white" />
        ) : (
            <ImageIcon className="text-white" />
        )}
        <input
          type="file"
          accept="image/*"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleAvatarChange}
          disabled={isPending}
          title="Change avatar"
        />
      </div>
    </div>
  );
}
