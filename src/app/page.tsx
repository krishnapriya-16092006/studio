import FdCalculator from "@/components/fd-calculator";
import { Banknote } from 'lucide-react';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 sm:p-8">
      <div className="w-full max-w-2xl">
        <header className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-primary p-3 text-primary-foreground shadow-md">
            <Banknote className="h-8 w-8" />
          </div>
          <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            FD Clarity
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Your Simple Fixed Deposit Calculator
          </p>
        </header>
        <FdCalculator />
      </div>
    </main>
  );
}
