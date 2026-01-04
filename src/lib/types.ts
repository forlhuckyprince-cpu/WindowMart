

import { Database } from './database.types';
import { User } from '@supabase/supabase-js';
import { z } from 'zod';

export type UserRole = 'consumer' | 'retailer' | 'wholesaler';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Shop = Database['public']['Tables']['shops']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];
export type Favorite = Database['public']['Tables']['favorites']['Row'];

export type ReviewWithAuthor = Review & {
  profiles: Profile | null;
}

export type ShopWithDetails = Shop & {
  products: Product[];
  profiles: { public_email: string | null, phone: string | null } | null; // Owner profile contact info
  reviews: ReviewWithAuthor[];
  favorites: { user_id: string }[];
};

export type ProductWithShop = Product & {
    shops: Shop | null;
}

export type ShopWithProducts = Shop & {
    products: Product[];
}

export type ShopWithPrice = Shop & {
    distance: number;
    price_level: 'Cheaper' | 'Average' | 'Expensive';
    average_price: number;
    is_open: boolean; // Placeholder for open status
    shop_type: 'retailer' | 'wholesaler' | null;
    favorites?: { user_id: string }[];
    products: Product[];
};


export const signupSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters.").max(20, "Username cannot be more than 20 characters."),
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

export const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  image_url: z.string().url('An image is required.').min(1, 'An image is required.'),
});

export const SmartSearchInputSchema = z.string();
export type SmartSearchInput = z.infer<typeof SmartSearchInputSchema>;

export const SmartSearchOutputSchema = z.object({
  productName: z.string().optional().describe('The specific product name if mentioned (e.g., "coffee beans", "iPhone 15").'),
  category: z.string().optional().describe('The product or shop category (e.g., "Groceries", "Electronics", "Apparel").'),
  priceQualifier: z.enum(['cheap', 'expensive', 'any']).default('any').describe("The user's price preference if mentioned."),
  locationHint: z.string().optional().describe("Any location mentioned in the query (e.g., 'near me', 'in Accra')."),
  originalQuery: z.string().describe("The original search query from the user.")
});
export type SmartSearchOutput = z.infer<typeof SmartSearchOutputSchema>;


export const SearchSuggestionsInputSchema = z.string();
export type SearchSuggestionsInput = z.infer<typeof SearchSuggestionsInputSchema>;

export const SearchSuggestionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe("A list of 3-4 relevant search suggestions."),
});
export type SearchSuggestionsOutput = z.infer<typeof SearchSuggestionsOutputSchema>;
