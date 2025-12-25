
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User as UserIcon } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { Profile } from '@/lib/types';

interface UserAvatarProps {
  user: User | null;
  profile: Profile | null;
  className?: string;
}

export function UserAvatar({ user, profile, className }: UserAvatarProps) {
  if (!user) return null;

  const getInitials = (email: string) => {
    return profile?.username?.charAt(0).toUpperCase() || email?.charAt(0).toUpperCase() || '?';
  };
  
  const avatarUrl = profile?.avatar_url;
  const username = profile?.username || user.email;

  return (
      <Avatar className={className}>
        <AvatarImage src={avatarUrl ?? undefined} key={avatarUrl} alt={username ?? 'User avatar'} />
        <AvatarFallback>
          {user.email ? getInitials(user.email) : <UserIcon />}
        </AvatarFallback>
      </Avatar>
  );
}
