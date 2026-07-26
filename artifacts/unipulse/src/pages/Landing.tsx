import { Activity, ShieldCheck, Heart, UserCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@workspace/replit-auth-web";
import { Link } from "wouter";

export default function LandingPage() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="px-6 lg:px-12 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-8 w-8 text-primary" />
          <span className="font-bold text-2xl text-primary tracking-tight">UniPulse</span>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => login()} className="font-medium">
            Log in
          </Button>
          <Button onClick={() => login()} className="font-medium hidden sm:flex">
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 lg:px-12 py-12 lg:py-24">
        <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm font-medium">
            <ShieldCheck className="h-4 w-4" />
            <span>Secure, private, and confidential</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground tracking-tight leading-tight">
            Mental wellness support,<br className="hidden sm:block" /> built for university life.
          </h1>
          
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            UniPulse helps you track your well-being, understand your patterns, and connect with clinical support when you need it—completely on your terms.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Button size="lg" onClick={() => login()} className="h-12 px-8 text-base w-full sm:w-auto">
              Start your journey <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid sm:grid-cols-3 gap-8 max-w-5xl mx-auto mt-24 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300 fill-mode-both">
          <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-card border shadow-sm">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
              <Activity className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-semibold">Track Patterns</h3>
            <p className="text-muted-foreground">Log mood, sleep, stress, and academic pressure to identify trends over time.</p>
          </div>
          
          <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-card border shadow-sm">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
              <UserCircle className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-semibold">Anonymous Care</h3>
            <p className="text-muted-foreground">Request appointments or start chats with counselors while protecting your identity.</p>
          </div>
          
          <div className="flex flex-col items-center text-center space-y-3 p-6 rounded-2xl bg-card border shadow-sm">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
              <Heart className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-semibold">Early Intervention</h3>
            <p className="text-muted-foreground">Get personalized recommendations and gentle nudges when you might need extra support.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-muted-foreground text-sm border-t">
        <p>© {new Date().getFullYear()} UniPulse. Clinical-grade student support.</p>
      </footer>
    </div>
  );
}
