import { APP_NAME } from '@/lib/constants';

export function SplashScreen() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background animate-scale-in-fade-in">
      <h1 className="text-4xl md:text-6xl font-headline font-bold text-foreground">
        <span className="w-fancy-letter">W</span>indow<span className="m-fancy-letter">M</span>art
      </h1>
    </div>
  );
}
