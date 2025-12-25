
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Profile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Heart, MessageSquare, Package, ChevronRight, Building, LogOut, Settings as SettingsIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { logout } from '@/lib/actions/auth';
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
import { Separator } from '@/components/ui/separator';
import { User } from '@supabase/supabase-js';

async function getProfileAndStats(userId: string) {
    const supabase = createClient();
    
    const profilePromise = supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
    const favoritesPromise = supabase
        .from('favorites')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);

    const reviewsPromise = supabase
        .from('reviews')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
        
    const [
        { data: profile, error: profileError },
        { count: favoritesCount },
        { count: reviewsCount }
    ] = await Promise.all([profilePromise, favoritesPromise, reviewsPromise]);

    if (profileError || !profile) {
        console.error("Error fetching profile", profileError);
        return { profile: null, stats: null };
    }

    return {
        profile,
        stats: {
            favorites: favoritesCount ?? 0,
            reviews: reviewsCount ?? 0,
        }
    };
}

function StatCard({ icon, value, label }: { icon: React.ReactNode, value: number, label: string }) {
    return (
        <div className="flex flex-col items-center gap-1">
            <div className="text-primary">{icon}</div>
            <p className="text-xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
        </div>
    )
}

function MenuItem({ href, icon, label, isLast = false }: { href: string, icon: React.ReactNode, label: string, isLast?: boolean }) {
    return (
        <Link href={href} className="flex items-center p-4">
            <div className="text-primary mr-4">{icon}</div>
            <span className="flex-grow text-foreground font-medium">{label}</span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
    )
}

export default async function MyProfilePage() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login?next=/home/my-profile');
    }

    const { profile, stats } = await getProfileAndStats(user.id);
    
    if (!profile || !stats) {
        // This case should be rare, as a profile is created on signup.
        return redirect('/signup/complete-profile');
    }
    
    const isSeller = profile.role === 'retailer' || profile.role === 'wholesaler';

    return (
        <div className="bg-muted/40 min-h-screen">
            <div className="container mx-auto py-6">
                <h1 className="text-2xl font-bold mb-4 px-4">Profile</h1>
                
                {/* User Info Card */}
                <Card className="mb-6 shadow-sm">
                    <CardContent className="p-4 flex items-center gap-4">
                        <UserAvatar user={user} profile={profile} className="h-16 w-16" />
                        <div className="flex-grow">
                            <p className="font-bold text-lg">{profile.username || 'New User'}</p>
                            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                        </div>
                         <Button asChild variant="ghost" size="icon">
                           <Link href="/home/my-profile/edit">
                             <SettingsIcon className="h-5 w-5" />
                           </Link>
                         </Button>
                    </CardContent>
                </Card>

                {/* Stats Card */}
                <Card className="mb-6 shadow-sm">
                    <CardContent className="p-4 flex justify-around">
                        <StatCard icon={<Heart className="h-6 w-6" />} value={stats.favorites} label="Favorites" />
                        <StatCard icon={<MessageSquare className="h-6 w-6" />} value={stats.reviews} label="Reviews" />
                        {isSeller && (
                            <StatCard icon={<Package className="h-6 w-6" />} value={0} label="Products" />
                        )}
                    </CardContent>
                </Card>

                {/* Menu */}
                <Card className="shadow-sm">
                    <CardContent className="p-0">
                       <MenuItem href="/home/favorites" icon={<Heart className="h-6 w-6" />} label="My Favorites" />
                       <Separator />
                       {isSeller && (
                           <>
                               <MenuItem href="/home/my-shop" icon={<Building className="h-6 w-6" />} label="My Shop" />
                               <Separator />
                           </>
                       )}
                       <MenuItem href="/home/my-profile/edit" icon={<SettingsIcon className="h-6 w-6" />} label="Settings" />
                       <Separator />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                             <button className="flex items-center p-4 w-full text-left text-destructive">
                                <div className="mr-4"><LogOut className="h-6 w-6" /></div>
                                <span className="flex-grow font-medium">Log Out</span>
                                <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            </button>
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
            </div>
        </div>
    );
}
