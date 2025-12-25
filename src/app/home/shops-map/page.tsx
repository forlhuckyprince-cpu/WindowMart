
import { createClient } from '@/lib/supabase/server';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AllShopsMap } from '@/components/home/all-shops-map';
import { Shop } from '@/lib/types';

async function getAllShops(): Promise<Shop[] | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from('profiles').select('role').eq('id', user.id).single() : { data: null };

  const userRole = profile?.role;
  const canSeeWholesale = userRole === 'retailer' || userRole === 'wholesaler';

  let query = supabase.from('shops').select('*, profiles!owner_id(role)');

  if (!canSeeWholesale) {
    query = query.eq('profiles.role', 'retailer');
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching all shops:', error);
    return null;
  }
  return data as Shop[];
}

export default async function AllShopsMapPage() {
  const shops = await getAllShops();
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

    
