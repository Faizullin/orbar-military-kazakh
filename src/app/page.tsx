import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { 
  Map as MapIcon, 
  Shield, 
  History, 
  Layout, 
  ArrowRight,
  Database,
  Users
} from "lucide-react";
import Link from "next/link";
import { Metadata } from "next";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const metadata: Metadata = {
  title: "Military Mapper | Tactical Scenario Planning",
  description: "A professional-grade web application for building, sharing, and presenting tactical military map situations.",
};

import { Header } from "@/components/layout/header";

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers()
  });

  const isAuthenticated = !!session;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/20">
      <Header user={session?.user} />

      <main className="flex-1 pt-0">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-24 lg:py-32">
          <div className="container relative z-10 px-4 sm:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8 max-w-2xl">
                <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                  Operational Planning Platform
                </Badge>
                <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.1]">
                  Master the <span className="text-primary italic">Tactical</span> Picture
                </h1>
                <p className="text-xl text-muted-foreground leading-relaxed">
                  The professional web-based solution for building, sharing, and presenting complex military map scenarios using industry-standard symbology.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  {isAuthenticated ? (
                    <Link href="/dashboard">
                      <Button size="lg" className="h-12 px-8 text-base font-semibold group w-full sm:w-auto">
                        Return to Dashboard
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/sign-up">
                      <Button size="lg" className="h-12 px-8 text-base font-semibold group w-full sm:w-auto">
                        Start Mapping Now
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </Link>
                  )}
                  <Link href="/testgeo">
                    <Button variant="outline" size="lg" className="h-12 px-8 text-base font-semibold w-full sm:w-auto">
                      Explore Symbols
                    </Button>
                  </Link>
                </div>
                <div className="flex items-center gap-6 pt-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    <span>Secure Storage</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Team Collaboration</span>
                  </div>
                </div>
              </div>

              {/* Visual Element / Mockup */}
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-tr from-primary/20 to-secondary/20 blur-3xl rounded-[3rem]" />
                <Card className="relative overflow-hidden border-border bg-card/50 backdrop-blur-sm shadow-2xl">
                   <div className="aspect-[16/10] bg-muted/30 flex items-center justify-center p-8">
                      <div className="grid grid-cols-3 gap-4 w-full h-full opacity-60">
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="rounded-lg border-2 border-dashed border-muted-foreground/20 flex items-center justify-center p-4">
                            <MapIcon className="h-8 w-8 text-muted-foreground/30" />
                          </div>
                        ))}
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                         <div className="bg-primary/10 border border-primary/20 p-6 rounded-full animate-pulse">
                            <Shield className="h-16 w-16 text-primary" />
                         </div>
                      </div>
                   </div>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-24 bg-muted/30">
          <div className="container px-4 sm:px-8">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Core Capabilities</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Built specifically for military professionals, providing the tools needed for modern staff-level planning.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <FeatureCard 
                icon={<Shield className="h-6 w-6 text-primary" />}
                title="NATO Symbology"
                description="Full support for APP-6 and MIL-STD-2525 standard unit icons and tactical graphics."
              />
              <FeatureCard 
                icon={<MapIcon className="h-6 w-6 text-primary" />}
                title="MGRS Precision"
                description="Navigate and plan using the Military Grid Reference System for pinpoint accuracy."
              />
              <FeatureCard 
                icon={<History className="h-6 w-6 text-primary" />}
                title="Story Mode"
                description="Walk through scenarios step-by-step for operational briefings and after-action reviews."
              />
              <FeatureCard 
                icon={<Layout className="h-6 w-6 text-primary" />}
                title="Scenario Management"
                description="Capture complete map states, including unit positions, overlays, and annotations."
              />
              <FeatureCard 
                icon={<Database className="h-6 w-6 text-primary" />}
                title="Asset Library"
                description="Manage a shared repository of topographic symbols and custom tactical assets."
              />
              <FeatureCard 
                icon={<Users className="h-6 w-6 text-primary" />}
                title="Seamless Sharing"
                description="Instantly share scenarios with your team via secure, authenticated links."
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 py-12">
        <div className="container px-4 sm:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            < Shield className="h-5 w-5 text-primary" />
            <span className="font-bold tracking-tight">Military Mapper</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Military Mapper Project. For professional military analysis.
          </p>
          <div className="flex gap-6">
            <Link href="/testgeo" className="text-xs text-muted-foreground hover:text-primary transition-colors underline">Symbol Test</Link>
            <Link href="/story" className="text-xs text-muted-foreground hover:text-primary transition-colors underline">Story Test</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <Card className="border-none shadow-none bg-background/50 hover:bg-background/80 transition-colors">
      <CardHeader>
        <div className="mb-2 p-3 bg-muted rounded-lg w-fit">
          {icon}
        </div>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription className="text-base">
          {description}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
