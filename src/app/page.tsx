
'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ArrowRight, BarChart, MapPin, ShieldCheck } from 'lucide-react';
import Image from 'next/image';

const onboardingScreens = [
  {
    icon: <BarChart className="h-10 w-10 text-primary" />,
    headline: "Know prices before you buy",
    body: "View real prices from nearby shops and avoid unexpected or unfair costs.",
    support: "Make informed decisions, every time.",
  },
  {
    icon: <MapPin className="h-10 w-10 text-primary" />,
    headline: "Compare shops around you",
    body: "See nearby shops on a map and compare prices before you step out.",
    highlights: ["Nearby price discovery", "Clear shop listings", "No guesswork"],
  },
  {
    icon: <ShieldCheck className="h-10 w-10 text-primary" />,
    headline: "Buy with confidence",
    body: "Transparent pricing helps you plan better and shop fairly.",
    trustPoints: ["Seller-controlled prices", "No hidden charges", "Fair competition"],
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
    <div
      className="relative flex h-[100svh] flex-col items-center justify-center overflow-hidden bg-background md:hidden"
      style={{
          '--background': '210 40% 98%',
          '--background-gradient-end': '210 40% 96.1%',
          '--primary': '221 83% 53%'
      } as React.CSSProperties}
    >
      {/* Background System */}
      <div className="absolute inset-0 z-0 premium-background" />
      
      {/* Top Bar with Logo and Skip Button */}
      <div className="absolute top-0 left-0 right-0 z-20 p-4 flex justify-between items-center h-16 max-w-md mx-auto">
        <div className="w-16"></div>
        <h1 className="text-xl md:text-2xl font-headline font-bold text-foreground">
            <span className="w-fancy-letter">W</span>indow<span className="m-fancy-letter">M</span>art
        </h1>
        <div className="w-16 text-right">
            <Button asChild variant="link" className="text-muted-foreground h-auto p-2">
                <Link href="/signup">Skip</Link>
            </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col justify-between pt-16 pb-8">
        {/* Swipable Screens */}
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {onboardingScreens.map((screen, index) => (
            <div key={index} className="flex h-full w-full flex-shrink-0 snap-center flex-col items-center justify-between p-6 text-center">
              {index === 0 && (
                <>
                  <Image
                    src="https://media.istockphoto.com/id/1289383957/photo/blurred-bangkok-city-night-background.jpg?s=612x612&w=0&k=20&c=703HmMWVVGZEzIidIjBe71s2btnHmSX1uJABxhkGaZs="
                    alt="Marketplace"
                    fill
                    className="object-cover -z-10"
                  />
                  <div className="absolute inset-0 bg-black/30 -z-10" />
                </>
              )}
              {/* This div is for vertical spacing */}
              <div className="w-full">
                  <div className={cn("transition-opacity duration-300", activeIndex === index ? "opacity-100" : "opacity-0")}>
                    <div className="mb-6 rounded-full bg-primary/10 p-5 fly-in inline-block">
                        {screen.icon}
                    </div>
                  </div>
              </div>

              <div className={cn("transition-opacity duration-300", activeIndex === index ? "opacity-100" : "opacity-0", index === 0 && 'text-white')}>
                <h2 className="text-2xl font-bold tracking-tight fly-in">{screen.headline}</h2>
                <p className={cn("mt-2 fly-in fly-in-delay", index !== 0 && 'text-muted-foreground')}>{screen.body}</p>
                
                {screen.support && (
                  <p className="mt-4 text-sm text-primary/80 font-medium fly-in fly-in-delay">{screen.support}</p>
                )}

                {screen.highlights && (
                    <div className="mt-4 space-y-1 text-left text-sm text-muted-foreground fly-in fly-in-delay">
                        {screen.highlights.map((item, i) => (
                            <p key={i} className="flex items-center"><ShieldCheck className="h-4 w-4 mr-2 text-primary/50" /> {item}</p>
                        ))}
                    </div>
                )}

                 {screen.trustPoints && (
                    <div className="mt-4 space-y-1 text-left text-sm text-muted-foreground fly-in fly-in-delay">
                        {screen.trustPoints.map((item, i) => (
                            <p key={i} className="flex items-center"><ShieldCheck className="h-4 w-4 mr-2 text-primary/50" /> {item}</p>
                        ))}
                    </div>
                )}
              </div>

               {/* This div is for vertical spacing */}
               <div className="w-full h-[76px]">{/* Spacer for pagination */}</div>
            </div>
          ))}
        </div>

        {/* Pagination and CTA */}
        <div className="absolute bottom-8 left-0 right-0 flex flex-col items-center gap-8 px-6">
          <div className="flex gap-2">
            {onboardingScreens.map((_, index) => (
              <button
                key={index}
                onClick={() => handleDotClick(index)}
                className={cn(
                  'h-2 w-2 rounded-full bg-slate-300 transition-all duration-300',
                  activeIndex === index ? 'w-5 bg-primary' : 'hover:bg-slate-400'
                )}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          
          <div className="w-full h-[76px] flex flex-col items-center justify-start">
            {activeIndex === onboardingScreens.length - 1 && (
                <div className="flex flex-col items-center gap-4 animate-fade-in w-full">
                    <Button asChild size="lg" className="w-full h-12">
                        <Link href="/signup">
                            Get Started <ArrowRight className="ml-2 h-5 w-5" />
                        </Link>
                    </Button>
                    <p className="text-sm text-muted-foreground">
                        I already have an account.{' '}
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
  // We will render a different component for desktop later.
  // For now, the focus is the mobile onboarding.
  return <OnboardingFlow />;
}
