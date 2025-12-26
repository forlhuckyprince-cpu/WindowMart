
import { createClient } from '@/lib/supabase/server';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AllShopsMap } from '@/components/home/all-shops-map';
import { Shop } from '@/lib/types';
import { User } from '@supabase/supabase-js';

async function getAllShops(user: User | null): Promise<Shop[] | null> {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('shops')
    .select('*, profiles(role)');

  if (error) {
    console.error('Error fetching all shops:', error);
    return null;
  }
  
  let viewerRole = null;
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    viewerRole = profile?.role;
  }

  const visibleShops = (data as any[]).filter(shop => {
      const ownerRole = shop.profiles?.role;
      if (viewerRole === 'consumer' || viewerRole === null) {
          return ownerRole === 'retailer';
      }
      if (viewerRole === 'retailer' || viewerRole === 'wholesaler') {
          return ownerRole === 'retailer' || ownerRole === 'wholesaler';
      }
      return true;
  });


  return visibleShops as Shop[];
}

export default async function AllShopsMapPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const shops = await getAllShops(user);
  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

  if (!apiKey || apiKey === "YOUR_MAPTILER_API_KEY") {
     return (
       <div className="container mx-auto py-8">
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Configuration Error</AlertTitle>
            <AlertDescription>
                The MapTiler API key is missing. Please add it to your environment variables to enable map functionality.
            </AlertDescription>
        </Alert>
       </div>
    );
  }

  if (!shops) {
    return (
        <div className="container mx-auto py-8">
            <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Could Not Load Shops</AlertTitle>
                <AlertDescription>
                    There was an issue fetching the shop data for the map. Please try again later.
                </AlertDescription>
            </Alert>
        </div>
    )
  }

  return <AllShopsMap apiKey={apiKey} shops={shops} />;
}

    