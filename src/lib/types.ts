
import { Database } from './database.types';

export type UserRole = 'consumer' | 'retailer' | 'wholesaler';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Shop = Database['public']['Tables']['shops']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];

export type ShopWithProducts = Shop & {
  products: Product[];
};
