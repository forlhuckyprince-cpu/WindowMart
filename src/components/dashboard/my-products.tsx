
'use client';

import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Product, ShopWithProducts } from '@/lib/types';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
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
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
  SheetFooter
} from '@/components/ui/sheet';
import { Package, PlusCircle, Trash, Loader2, Edit, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { upsertProduct, deleteProduct } from '@/lib/actions/products';

const productSchema = z.object({
  id: z.string().optional(),
  shop_id: z.string(),
  name: z.string().min(3, 'Product name must be at least 3 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  price: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive('Price must be a positive number.')
  ),
  image_url: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
});

type MyProductsProps = {
  shop: ShopWithProducts;
};

export function MyProducts({ shop }: MyProductsProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      shop_id: shop.id,
      name: '',
      description: '',
      price: 0,
      image_url: '',
    },
  });

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    form.reset({
      id: product.id,
      shop_id: shop.id,
      name: product.name,
      description: product.description || '',
      price: product.price,
      image_url: product.image_url || '',
    });
    setIsSheetOpen(true);
  };

  const handleAddNew = () => {
    setSelectedProduct(null);
    form.reset({
      shop_id: shop.id,
      name: '',
      description: '',
      price: 0,
      image_url: '',
    });
    setIsSheetOpen(true);
  };
  
  const onSubmit = async (values: z.infer<typeof productSchema>) => {
    setIsSubmitting(true);
    const result = await upsertProduct(values);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Error saving product',
        description: result.error.message,
      });
    } else {
      toast({
        title: `Product ${selectedProduct ? 'Updated' : 'Created'}`,
        description: `${values.name} has been saved successfully.`,
      });
      setIsSheetOpen(false);
      router.refresh(); // Refresh the page to show the new/updated product
    }
    setIsSubmitting(false);
  };
  
  const handleDelete = async (productId: string) => {
    const result = await deleteProduct(productId);
     if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Error deleting product',
        description: result.error.message,
      });
    } else {
      toast({
        title: `Product Deleted`,
        description: `The product has been deleted successfully.`,
      });
      router.refresh();
    }
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
            <h1 className="text-3xl font-bold tracking-tight">Manage My Products</h1>
            <p className="text-muted-foreground">Add, edit, or remove products for your shop.</p>
        </div>
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button onClick={handleAddNew}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add New Product
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-lg">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
                <SheetHeader>
                  <SheetTitle>{selectedProduct ? 'Edit Product' : 'Add New Product'}</SheetTitle>
                  <SheetDescription>
                    Fill in the details below. Click save when you're done.
                  </SheetDescription>
                </SheetHeader>
                <div className="py-4 space-y-4 flex-grow overflow-y-auto pr-6">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem><FormLabel>Product Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem><FormLabel>Price ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="image_url" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Image URL (Optional)</FormLabel>
                            <FormControl><Input {...field} placeholder="https://..." /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>
                 <SheetFooter>
                    <SheetClose asChild>
                        <Button type="button" variant="outline">Cancel</Button>
                    </SheetClose>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="animate-spin" />}
                        {isSubmitting ? 'Saving...' : 'Save Product'}
                    </Button>
                </SheetFooter>
              </form>
            </Form>
          </SheetContent>
        </Sheet>
      </div>

      {shop.products.length > 0 ? (
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shop.products.map((product) => {
             const productImage = PlaceHolderImages.find(img => img.id.includes('product')) || PlaceHolderImages[1];
             return (
                <Card key={product.id} className="overflow-hidden flex flex-col">
                    <CardHeader className="p-0">
                        <div className="relative h-48 w-full">
                            <Image src={product.image_url || productImage.imageUrl} alt={product.name} fill className="object-cover" data-ai-hint="product item" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 flex-grow">
                        <CardTitle className="text-lg">{product.name}</CardTitle>
                        <p className="text-xl font-semibold text-primary mt-1">${product.price.toFixed(2)}</p>
                        <CardDescription className="mt-2 text-sm line-clamp-3">{product.description}</CardDescription>
                    </CardContent>
                    <CardFooter className="p-4 bg-muted/50 flex justify-end gap-2">
                         <Button variant="outline" size="sm" onClick={() => handleEdit(product)}>
                            <Edit className="h-4 w-4" />
                         </Button>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm">
                                    <Trash className="h-4 w-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete your product.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(product.id)} className="bg-destructive hover:bg-destructive/90">
                                        Yes, delete it
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardFooter>
                </Card>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border-2 border-dashed shadow-sm mt-16">
            <Package className="h-16 w-16 text-muted-foreground" />
            <h3 className="mt-4 text-xl font-semibold">No Products Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">Click "Add New Product" to get started.</p>
        </div>
      )}
    </div>
  );
}
