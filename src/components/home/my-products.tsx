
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
import { Loader2, PlusCircle, Trash2, X, Upload } from 'lucide-react';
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
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '../ui/carousel';
import { createClient } from '@/lib/supabase/client';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  image_urls: z.array(z.string().url()).optional(),
});

type AddProductFormProps = { 
  shopId: string;
  onProductAdded: () => void;
}

function AddProductForm({ shopId, onProductAdded }: AddProductFormProps) {
  const { toast } = useToast();
  const [state, dispatch, isPending] = useActionState(addProduct, { status: '', message: '' });
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: { name: '', description: '', price: 0, image_urls: [] },
  });

  useEffect(() => {
    if (state.status === 'success') {
      toast({ title: 'Success!', description: state.message as string });
      form.reset();
      setImagePreviews([]);
      setSelectedFiles([]);
      onProductAdded();
    } else if (state.status === 'error') {
      toast({ variant: 'destructive', title: 'Error', description: state.message as string });
    }
  }, [state, toast, form, onProductAdded]);
  
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    
    const newFiles = Array.from(files);

    if (selectedFiles.length + newFiles.length > 3) {
        toast({ variant: 'destructive', title: 'Too many images', description: 'You can upload a maximum of 3 images.'});
        return;
    };

    setSelectedFiles(prev => [...prev, ...newFiles]);

    const newPreviews = newFiles.map(file => URL.createObjectURL(file));
    setImagePreviews(prev => [...prev, ...newPreviews]);
  }
  
  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  }

  const handleFormSubmit = async (values: z.infer<typeof productSchema>) => {
      setIsUploading(true);
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
          toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in.' });
          setIsUploading(false);
          return;
      }

      const imageUrls: string[] = [];
      const productIdForStorage = crypto.randomUUID();

      for (const file of selectedFiles) {
        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/${productIdForStorage}/${Date.now()}.${fileExt}`;
        const { error } = await supabase.storage
            .from('products')
            .upload(filePath, file);

        if (error) {
            toast({ variant: 'destructive', title: 'Upload Error', description: `Failed to upload ${file.name}: ${error.message}` });
            setIsUploading(false);
            return; // Stop if one upload fails
        }

        const { data: urlData } = supabase.storage.from('products').getPublicUrl(filePath);
        imageUrls.push(urlData.publicUrl);
      }

      setIsUploading(false);

      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('price', values.price.toString());
      formData.append('description', values.description || '');
      formData.append('shop_id', shopId);
      formData.append('image_urls', JSON.stringify(imageUrls));

      dispatch(formData);
  }

  const isSubmitDisabled = isPending || isUploading || !form.formState.isValid;

  return (
    <Card>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)}>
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
                             <FormLabel>Product Images ({selectedFiles.length}/3)</FormLabel>
                             <div className="mt-2 grid grid-cols-3 gap-2">
                                {imagePreviews.map((preview, index) => (
                                    <div key={index} className="relative aspect-square">
                                        <Image src={preview} alt={`Product image ${index + 1}`} fill className="object-cover rounded-md" />
                                        <Button type="button" size="icon" variant="destructive" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => removeImage(index)}>
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                                {selectedFiles.length < 3 && (
                                     <FormItem>
                                        <FormControl>
                                            <label htmlFor="product-images-upload" className="aspect-square w-full relative bg-muted rounded-lg flex items-center justify-center cursor-pointer hover:bg-muted/80">
                                                <div className="text-muted-foreground text-sm text-center p-2">
                                                    <Upload className="mx-auto mb-1"/> Add Image(s)
                                                </div>
                                                <Input
                                                    id="product-images-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    className="opacity-0 w-full h-full cursor-pointer absolute inset-0"
                                                    onChange={handleImageChange}
                                                    disabled={isUploading}
                                                />
                                            </label>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            </div>
                            <FormDescription>You can upload up to 3 images.</FormDescription>
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isSubmitDisabled}>
                        {(isPending || isUploading) ? <Loader2 className="animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                        {(isPending || isUploading) ? 'Adding...' : 'Add Product'}
                    </Button>
                </CardFooter>
            </form>
        </Form>
    </Card>
  )
}

type MyProductsProps = {
    shop: ShopWithProducts;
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
                {product.image_urls && product.image_urls.length > 0 ? (
                    <Carousel>
                        <CarouselContent>
                            {product.image_urls.map((url, index) => (
                                <CarouselItem key={index}>
                                    <div className="relative h-48 w-full">
                                        <Image src={url} alt={product.name} fill className="object-cover" />
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                        {product.image_urls.length > 1 && (
                            <>
                                <CarouselPrevious className="absolute left-2 top-1/2 -translate-y-1/2" />
                                <CarouselNext className="absolute right-2 top-1/2 -translate-y-1/2" />
                            </>
                        )}
                    </Carousel>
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
                        {isPending ? <Loader2 className="animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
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
