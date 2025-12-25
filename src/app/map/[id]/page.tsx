
import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { MapView } from '@/components/shared/map-view';
import { Shop } from '@/lib/types';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

async function getShop(id: string): Promise<Shop | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error(`Error fetching shop with id ${id}:`, error);
  }

  return data;
}

export default async function MapPage({ params }: { params: { id: string } }) {
  const shop = await getShop(params.id);
  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

  if (!shop) {
    notFound();
  }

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

  if (!shop.latitude || !shop.longitude) {
    return (
        <div className="container mx-auto py-8">
            <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Location Not Available</AlertTitle>
                <AlertDescription>
                    This shop has not set its location on the map yet.
                </AlertDescription>
            </Alert>
        </div>
    )
  }

  return <MapView apiKey={apiKey} shop={shop} />;
}
