"use client"

import * as React from "react"
import {
  LayoutDashboard,
  Map as MapIcon,
  FileText,
  Settings,
  Shield,
  History,
  Library,
  ChevronRight,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarRail,
} from "@/components/ui/sidebar"
import Link from "next/link"

const navMain = [
  {
    title: "Planning",
    url: "#",
    items: [
      {
        title: "Overview",
        url: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        title: "My Scenarios",
        url: "/scenarios",
        icon: MapIcon,
      },
      {
        title: "Templates",
        url: "/templates",
        icon: FileText,
      },
    ],
  },
  {
    title: "Tools Library",
    url: "#",
    items: [
      {
        title: "Asset Library",
        url: "/symbols",
        icon: Library,
      },
      {
        title: "Story Mode",
        url: "/story",
        icon: History,
      },
    ],
  },
  {
    title: "System",
    url: "#",
    items: [
      {
        title: "Settings",
        url: "/settings",
        icon: Settings,
      },
    ],
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Shield className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold text-lg tracking-tight">Military Mapper</span>
                  <span className="text-xs text-muted-foreground">Tactical Platform</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {navMain.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title}>
                      <Link href={item.url}>
                        <item.icon className="size-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
         {/* Could add a simplified user nav here or leave for header */}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
