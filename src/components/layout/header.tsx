import Link from "next/link"
import { Menu } from "lucide-react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { UserNav } from "@/components/layout/user-nav"
import { ThemeToggle } from "@/components/layout/theme-toggle"

type HeaderProps = {
  navLinks: { href: string; label: string }[];
}

export function Header({ navLinks }: HeaderProps) {
  return (
    <header className="fixed top-2 sm:top-3 md:top-4 inset-x-2 sm:inset-x-4 md:inset-x-6 z-[100] max-w-6xl mx-auto h-14 sm:h-16 flex items-center bg-background/40 backdrop-blur-xl border border-white/10 rounded-2xl px-4 sm:px-6 shadow-2xl shadow-black/20">
      <nav className="hidden flex-col gap-6 text-lg font-medium lg:flex lg:flex-row lg:items-center lg:gap-5 xl:gap-6 lg:text-sm">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-bold mr-4 group"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center shadow-lg shadow-primary/30 group-hover:shadow-primary/50 transition-shadow">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-white"
            >
              <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              <path d="M12 20h-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="M12 20h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
              <path d="M12 12h8" />
              <path d="M12 8h8" />
              <path d="M12 16h8" />
            </svg>
          </div>
          <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">CitySync</span>
        </Link>
        {navLinks.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="text-muted-foreground/80 transition-colors hover:text-foreground whitespace-nowrap font-medium hover:text-primary"
          >
            {label}
          </Link>
        ))}
      </nav>
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 lg:hidden h-8 w-8 sm:h-10 sm:w-10"
          >
            <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>
              <Link
                href="#"
                className="flex items-center gap-2 text-lg font-semibold"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6 text-primary"
                >
                  <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  <path d="M12 20h-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <path d="M12 20h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
                  <path d="M12 12h8" />
                  <path d="M12 8h8" />
                  <path d="M12 16h8" />
                </svg>
                <span>CitySync</span>
              </Link>
            </SheetTitle>
            <SheetDescription>
              Navigate through the application.
            </SheetDescription>
          </SheetHeader>
          <nav className="grid gap-6 text-lg font-medium mt-8">
            {navLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="text-muted-foreground hover:text-foreground">
                {label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      <div className="flex w-full items-center gap-2 sm:gap-3 md:gap-4 md:ml-auto justify-end">
        <ThemeToggle />
        <UserNav />
      </div>
    </header>
  )
}
