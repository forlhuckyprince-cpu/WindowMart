
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { ShopWithProducts, Product } from '@/lib/types';
import { addProduct, deleteProduct } from '@/lib/actions/products';
import { useToast } from '@/hooks/use-toast';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, Upload } from 'lucide-react';
import Image from 'next/image';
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
} from "@/components/ui/alert-dialog"
import { uploadImage } from '@/lib/actions/image';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  image_url: z.string().optional(),
});

type MyProductsProps = {
  shop: ShopWithProducts;
};

function AddProductForm({ shopId, onProductAdded }: { shopId: string, onProductAdded: () => void }) {
  const [state, dispatch, isPending] = useActionState(addProduct, { status: '', message: '' });
  const { toast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: { name: '', description: '', price: 0, image_url: '' },
  });

  useEffect(() => {
    if (state.status === 'success') {
      toast({ title: 'Success!', description: state.message as string });
      form.reset();
      setImagePreview(null);
      onProductAdded();
    } else if (state.status === 'error') {
      toast({ variant: 'destructive', title: 'Error', description: state.message as string });
    }
  }, [state, toast, form, onProductAdded]);
  
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImagePreview(URL.createObjectURL(file));
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    
    const result = await uploadImage(formData);

    if (result.status === 'success' && result.url) {
        form.setValue('image_url', result.url);
        setImagePreview(result.url);
        toast({ title: 'Image Uploaded', description: 'Product image is ready to be saved.' });
    } else {
        toast({ variant: 'destructive', title: 'Upload Failed', description: result.message });
        setImagePreview(null); // Revert on failure
    }
    setIsUploading(false);
  }

  return (
    <Card>
        <Form {...form}>
            <form action={dispatch}>
                 <input type="hidden" name="shop_id" value={shopId} />
                 <FormField
                    control={form.control}
                    name="image_url"
                    render={({ field }) => (
                        <input type="hidden" {...field} />
                    )}
                />
                <CardHeader>
                    <CardTitle>Add a New Product</CardTitle>
                    <CardDescription>Fill in the details to list a new item in your shop.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Product Name</FormLabel>
                                    <FormControl><Input placeholder="e.g., Organic Coffee Beans" {...field} /></FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="price"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Price (GHC)</FormLabel>
                                    <FormControl><Input type="number" step="0.01" placeholder="e.g., 15.99" {...field} /></FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl><Textarea placeholder="Describe your product..." {...field} /></FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="space-y-2">
                             <FormLabel>Product Image</FormLabel>
                             <div className="mt-2 aspect-square w-full relative bg-muted rounded-lg flex items-center justify-center">
                                {imagePreview ? (
                                    <Image src={imagePreview} alt="Product preview" fill className="object-cover rounded-lg" />
                                ) : (
                                    <div className="text-muted-foreground text-sm">No image</div>
                                )}
                                {(isUploading) && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                                        <Loader2 className="animate-spin text-white" />
                                    </div>
                                )}
                                <div className="absolute inset-0">
                                    <div className="relative w-full h-full">
                                        <input
                                            id="product-image-upload"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="opacity-0 w-full h-full cursor-pointer absolute inset-0"
                                            disabled={isUploading}
                                        />
                                        <div className="absolute bottom-2 right-2">
                                            <Button type="button" size="sm" asChild>
                                                <label htmlFor="product-image-upload">
                                                    <Upload className="mr-2 h-4 w-4"/>
                                                    Upload
                                                </label>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isPending || isUploading}>
                        {isPending ? <Loader2 className="animate-spin" /> : <PlusCircle />}
                        {isPending ? 'Adding...' : 'Add Product'}
                    </Button>
                </CardFooter>
            </form>
        </Form>
    </Card>
  )
}

export function MyProducts({ shop }: MyProductsProps) {
    const [isAdding, setIsAdding] = useState(false);

    return (
        <div className="container mx-auto py-8 space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Manage Products</h1>
                    <p className="text-muted-foreground">Add, edit, or remove products for {shop.shop_name}.</p>
                </div>
                <Button onClick={() => setIsAdding(!isAdding)} variant={isAdding ? 'outline' : 'default'}>
                    {isAdding ? 'Cancel' : 'Add New Product'}
                </Button>
            </div>

            {isAdding && <AddProductForm shopId={shop.id} onProductAdded={() => setIsAdding(false)}/>}
            
            <div className="space-y-4">
                 <h2 className="text-2xl font-bold tracking-tight">Your Products ({shop.products.length})</h2>
                 {shop.products.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {shop.products.map(product => <ProductCard key={product.id} product={product} />)}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center p-8 rounded-lg border border-dashed shadow-sm mt-16">
                        <h3 className="mt-4 text-xl font-semibold">No Products Yet</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Click "Add New Product" to get started.</p>
                    </div>
                )}
            </div>
        </div>
    )
}

function ProductCard({ product }: { product: Product }) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteProduct(product.id);
      if (result.status === 'success') {
        toast({ title: 'Product Deleted', description: result.message });
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    });
  };
  
  return (
     <Card className="overflow-hidden">
        <CardHeader className="p-0">
            <div className="relative h-48 w-full bg-muted">
                {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} fill className="object-cover" />
                ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted-foreground text-sm">No image</div>
                )}
            </div>
        </CardHeader>
        <CardContent className="p-4">
            <CardTitle className="text-lg">{product.name}</CardTitle>
            <p className="text-xl font-semibold text-primary mt-1">GHC{product.price.toFixed(2)}</p>
            <CardDescription className="mt-2 text-sm line-clamp-3 h-[3.75rem]">{product.description}</CardDescription>
        </CardContent>
        <CardFooter className="bg-muted/50 p-2">
             <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" className="w-full" disabled={isPending}>
                        {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        {isPending ? 'Deleting...' : 'Delete'}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the product from your shop.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                        Continue
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </CardFooter>
    </Card>
  )
}

    

    