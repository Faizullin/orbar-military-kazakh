"use client";

import { signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Plus, 
  FileText, 
  Settings, 
  LogOut, 
  LayoutDashboard,
  Map as MapIcon,
  Clock,
  ChevronRight
} from "lucide-react";
import Link from "next/link";

interface User {
    name?: string | null;
    email: string;
}

export default function DashboardContent({ user }: { user: User }) {
    return (
        <div className="p-8 space-y-8 max-w-7xl mx-auto w-full">
            {/* Welcome Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Welcome, {user.name || "Commander"}</h2>
                    <p className="text-muted-foreground">Here is your current operational overview.</p>
                </div>
                <Link href="/testgeo">
                    <Button className="shadow-lg shadow-primary/20 gap-2">
                        <Plus className="h-4 w-4" />
                        New Scenario
                    </Button>
                </Link>
            </div>

            {/* Stats/Quick Actions */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Active Scenarios" value="12" icon={<MapIcon className="h-4 w-4 text-primary" />} />
                <StatCard title="Last Updated" value="2h ago" icon={<Clock className="h-4 w-4 text-primary" />} />
                <StatCard title="Shared With Me" value="5" icon={<Users className="h-4 w-4 text-primary" />} />
                <StatCard title="Storage Used" value="45%" icon={<Database className="h-4 w-4 text-primary" />} />
            </div>

            {/* Recent Content */}
            <div className="grid lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Recent Activity</CardTitle>
                            <CardDescription>Scenarios you've recently modified.</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="text-primary hover:text-primary">View all</Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <ActivityItem name="Alpha Strike Planning" time="Adjusted unit positions" date="Today" />
                        <ActivityItem name="Border Patrol Route" time="Added 4 new overlays" date="Yesterday" />
                        <ActivityItem name="Urban Defense Scenario" time="Updated MGRS coordinates" date="Mar 11" />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Quick Links</CardTitle>
                        <CardDescription>Frequently used tools.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <QuickLink href="/testgeo" label="Symbol Editor" />
                        <QuickLink href="/story" label="Story Presenter" />
                        <QuickLink href="/symbols" label="Asset Library" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}


function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
    return (
        <Card className="bg-card/50">
            <CardContent className="p-4 flex items-center justify-between">
                <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                    <p className="text-2xl font-bold">{value}</p>
                </div>
                <div className="p-2 bg-primary/10 rounded-full">
                    {icon}
                </div>
            </CardContent>
        </Card>
    );
}

function ActivityItem({ name, time, date }: { name: string, time: string, date: string }) {
    return (
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer group">
            <div className="flex items-center gap-4">
                <div className="bg-background border border-border rounded p-2 group-hover:border-primary/50 transition-colors">
                    <MapIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div className="space-y-0.5">
                    <p className="font-semibold text-sm">{name}</p>
                    <p className="text-xs text-muted-foreground leading-none">{time}</p>
                </div>
            </div>
            <div className="text-right flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{date}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
        </div>
    );
}

function QuickLink({ href, label }: { href: string, label: string }) {
    return (
        <Link href={href} className="flex items-center justify-between p-3 rounded-md bg-muted/40 hover:bg-muted transition-colors border border-transparent hover:border-border">
            <span className="text-sm font-medium">{label}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </Link>
    );
}

// Dummy components for StatCard since I can't import Database/Users from lucide-react in child if not imported in parent but I did import them in Home.
// Wait, I should import them here too.
import { Database, Users, ArrowRight } from "lucide-react";
