
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { Profile } from '@/lib/types';

interface UserAvatarProps {
  user: User;
  profile: Profile | null;
}

export function UserAvatar({ user, profile }: UserAvatarProps) {

  const getInitials = (email: string) => {
    return profile?.username?.charAt(0).toUpperCase() || email?.charAt(0).toUpperCase() || '?';
  };
  
  const avatarUrl = profile?.avatar_url;
  const username = profile?.username || user.email;

  return (
      <Avatar className="h-10 w-10 border-2 border-primary">
        <AvatarImage src={avatarUrl ?? undefined} key={avatarUrl} alt={username ?? 'User avatar'} />
        <AvatarFallback className="bg-primary text-primary-foreground">
          {user.email ? getInitials(user.email) : <UserIcon />}
        </AvatarFallback>
      </Avatar>
  );
}
