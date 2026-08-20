"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { LayoutDashboard, Users, FileText, Settings, Send, LogOut, Activity } from "lucide-react"
import { signOut } from "next-auth/react"

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Applications', href: '/dashboard/applications', icon: Users },
  { name: 'Quick Send', href: '/dashboard/quick-send', icon: Send },
  { name: 'Templates', href: '/dashboard/templates', icon: FileText },
  { name: 'System Logs', href: '/dashboard/logs', icon: Activity },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <>
      {/* Mobile Top Bar (Logo and Theme Toggle) */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200/60 dark:border-white/10 bg-white/50 dark:bg-[#0A0A0A] backdrop-blur-xl sticky top-0 z-40">
        <div className="flex items-center">
          <Send className="h-5 w-5 text-primary mr-2" />
          <span className="text-base font-bold">ResumeFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <button onClick={() => signOut()} className="text-red-600">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Sidebar (Desktop Side, Mobile Bottom) */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex h-16 w-full flex-row justify-around items-center border-t border-slate-200/60 dark:border-white/10 bg-white/80 dark:bg-[#0A0A0A]/80 backdrop-blur-xl md:static md:h-screen md:w-64 md:flex-col md:justify-start md:border-r md:border-t-0 md:bg-white/50 md:dark:bg-[#0A0A0A]">
        
        {/* Desktop Logo */}
        <div className="hidden md:flex h-16 items-center px-6 py-4 border-b border-slate-200/60 dark:border-white/10 w-full shrink-0">
          <Send className="h-6 w-6 text-primary mr-3" />
          <span className="text-lg font-bold">ResumeFlow</span>
        </div>
        
        {/* Navigation Links */}
        <div className="flex w-full flex-row justify-around px-2 py-2 md:flex-col md:space-y-2 md:px-4 md:py-6 md:justify-start overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 px-2 py-1 md:px-3 md:py-2.5 rounded-md text-xs md:text-sm font-medium transition-colors flex-1 md:flex-none justify-center
                  ${isActive 
                    ? 'text-primary md:bg-primary/10' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800'
                  }`}
              >
                <item.icon className="h-5 w-5 md:h-4 md:w-4 mb-1 md:mb-0 shrink-0" />
                <span className="text-[10px] md:text-sm whitespace-nowrap leading-none md:leading-normal md:inline">{item.name}</span>
              </Link>
            )
          })}
        </div>

        {/* Desktop Footer (Sign out, Theme) */}
        <div className="hidden md:flex p-4 border-t border-slate-200/60 dark:border-white/10 w-full items-center justify-between mt-auto shrink-0">
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
          <ThemeToggle />
        </div>
      </div>
    </>
  )
}
