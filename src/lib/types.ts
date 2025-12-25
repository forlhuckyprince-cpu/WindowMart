import { Database } from './database.types';
import { User } from '@supabase/supabase-js';

export type UserRole = 'consumer' | 'retailer' | 'wholesaler';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Shop = Database['public']['Tables']['shops']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];

export type ShopWithProducts = Shop & {
  products: Product[];
};

export type ShopWithProductsAndOwner = Shop & {
    products: Product[];
    profiles: Profile | null;
}

export type ProfileWithUser = Profile & { user: User };

    