"use client"

import * as React from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { LogOut, User, Shield } from "lucide-react"
import { signOut } from "@/lib/auth-client"
import Image from "next/image"
import Link from "next/link"

interface User {
  name?: string | null
  email: string
  image?: string | null
}

interface HeaderProps {
  user?: User | null
  showTrigger?: boolean
}

export function Header({ user, showTrigger = false }: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 bg-background/80 backdrop-blur-md sticky top-0 z-30">
      <div className="flex items-center gap-2">
        {showTrigger && (
          <>
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
          </>
        )}
        <div className="flex sm:hidden items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-bold">Military Mapper</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <UserNav user={user} />
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}

function UserNav({ user }: { user: User }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full bg-muted flex items-center justify-center border border-border shadow-sm overflow-hidden">
          {user.image ? (
              <Image src={user.image} alt={user.name || "User"} width={32} height={32} className="h-full w-full object-cover" unoptimized />
          ) : (
              <span className="text-xs font-medium uppercase">{user.name?.[0] || user.email[0]}</span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.name || "User"}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile" className="flex items-center gap-2 cursor-pointer w-full">
            <User className="mr-2 h-4 w-4" />
            <span>Profile settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          className="text-destructive focus:text-destructive cursor-pointer"
          onClick={() => signOut({
              fetchOptions: {
                  onSuccess: () => {
                      window.location.href = "/sign-in";
                  }
              }
          })}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
