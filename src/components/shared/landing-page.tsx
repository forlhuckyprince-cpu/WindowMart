

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, BarChart, Map, ShieldCheck } from 'lucide-react';
import Image from 'next/image';

const features = [
  {
    icon: <BarChart className="h-8 w-8 text-primary" />,
    title: 'Combat Inflation',
    description: 'Sellers display accurate prices, fostering healthy competition that keeps prices fair and transparent for everyone.',
  },
  {
    icon: <ShieldCheck className="h-8 w-8 text-primary" />,
    title: 'Avoid Price Gouging',
    description: 'Buyers know the price before they even visit the shop, eliminating "status-based" price hikes and ensuring fair trade.',
  },
  {
    icon: <Map className="h-8 w-8 text-primary" />,
    title: 'Discover Local Shops',
    description: 'Explore a map of nearby retailers and wholesalers, find products you need, and support local businesses.',
  },
];

export function LandingPage() {
  return (
    <div className="flex flex-col min-h-[calc(100vh_-_4rem)]">
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-primary/10">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
               <div className="relative h-64 w-full lg:h-auto rounded-xl overflow-hidden shadow-2xl">
                 <Image
                    src="https://picsum.photos/seed/10/1200/800"
                    alt="Hero"
                    data-ai-hint="market shopping"
                    fill
                    className="object-cover"
                 />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
               </div>
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    Fair Prices, Found Locally.
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    WindowMart empowers buyers with transparent pricing and connects them with local retailers, building a fairer marketplace for all.
                  </p>
                </div>
                <div className="w-full max-w-sm space-y-2">
                   <Button asChild size="lg" className="w-full">
                        <Link href="/signup">
                            Get Started
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </Link>
                    </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="w-full py-12 md:py-24 lg:py-32 bg-background">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">Key Features</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">A Marketplace Built on Trust</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our platform is designed to create a balanced ecosystem where consumers, retailers, and wholesalers can thrive together.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 lg:max-w-none mt-12">
              {features.map((feature, index) => (
                <Card key={index} className="shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader className="flex flex-col items-center text-center">
                    <div className="mb-4 rounded-full bg-primary/10 p-4">
                        {feature.icon}
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-center text-muted-foreground">
                    {feature.description}
                  </CardContent>
                </Card>
              ))}
            </div>
             <div className="mt-16 text-center">
                <Button asChild size="lg">
                    <Link href="/signup">
                        Join the Community
                        <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
