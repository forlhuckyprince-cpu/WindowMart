
'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ArrowRight, BarChart, MapPin, ShieldCheck } from 'lucide-react';

const onboardingScreens = [
  {
    icon: <BarChart className="h-10 w-10 text-primary" />,
    headline: "Know prices before you buy",
    body: "See real prices from nearby shops and avoid unexpected costs.",
  },
  {
    icon: <MapPin className="h-10 w-10 text-primary" />,
    headline: "Compare nearby shops",
    body: "View shops around you on a map and choose the best price before you move.",
  },
  {
    icon: <ShieldCheck className="h-10 w-10 text-primary" />,
    headline: "Buy with confidence",
    body: "Transparent pricing helps you plan better and shop fairly.",
  },
];

function OnboardingFlow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const scrollLeft = scrollContainerRef.current.scrollLeft;
      const screenWidth = scrollContainerRef.current.offsetWidth;
      const newIndex = Math.round(scrollLeft / screenWidth);
      if (newIndex !== activeIndex) {
        setActiveIndex(newIndex);
      }
    }
  };
  
  const handleDotClick = (index: number) => {
    if (scrollContainerRef.current) {
      const screenWidth = scrollContainerRef.current.offsetWidth;
      scrollContainerRef.current.scrollTo({
        left: screenWidth * index,
        behavior: 'smooth',
      });
      setActiveIndex(index);
    }
  }

  return (
    <div className="relative flex h-screen flex-col items-center justify-center overflow-hidden bg-background md:hidden">
      {/* Background Styling */}
      <div className="absolute inset-0 z-0 premium-background" />

      {/* Main Content */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col justify-between p-4 pt-16 pb-8">
        {/* Swipable Screens */}
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex h-full w-full snap-x snap-mandatory overflow-x-auto"
        >
          {onboardingScreens.map((screen, index) => (
            <div key={index} className="flex h-full w-full flex-shrink-0 snap-center flex-col items-center justify-center p-4 text-center">
              <div className="mb-6 rounded-full bg-primary/10 p-5">{screen.icon}</div>
              <h2 className="text-2xl font-bold tracking-tight">{screen.headline}</h2>
              <p className="mt-2 text-muted-foreground">{screen.body}</p>
            </div>
          ))}
        </div>

        {/* Pagination and CTA */}
        <div className="flex flex-col items-center gap-8">
          <div className="flex gap-2">
            {onboardingScreens.map((_, index) => (
              <button
                key={index}
                onClick={() => handleDotClick(index)}
                className={cn(
                  'h-2 w-2 rounded-full bg-muted-foreground/30 transition-all',
                  activeIndex === index ? 'w-4 bg-primary' : ''
                )}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          
          <div className="w-full h-12">
            {activeIndex === onboardingScreens.length - 1 && (
                <div className="flex flex-col items-center gap-4 animate-fade-in w-full">
                    <Button asChild size="lg" className="w-full">
                        <Link href="/signup">
                            Get Started <ArrowRight className="ml-2 h-5 w-5" />
                        </Link>
                    </Button>
                    <p className="text-sm text-muted-foreground">
                        Already have an account?{' '}
                        <Link href="/login" className="font-semibold text-primary hover:underline">
                            Log in
                        </Link>
                    </p>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


export default function Home() {
  return <OnboardingFlow />;
}
