import { Database } from './database.types';
import { User } from '@supabase/supabase-js';
import { z } from 'zod';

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

export const signupSchema = z.object({
  username: z.string().min(3).max(20),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['consumer', 'retailer', 'wholesaler']),
  phone: z.string().optional(),
  public_email: z.string().email({ message: "Please enter a valid email."}).optional().or(z.literal('')),
}).refine(data => {
    if ((data.role === 'retailer' || data.role === 'wholesaler') && !data.phone) {
        return false;
    }
    return true;
}, {
    message: 'Phone number is required for sellers.',
    path: ['phone'],
});
    