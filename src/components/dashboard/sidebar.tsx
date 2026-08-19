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
    <div className="flex w-64 flex-col border-r border-slate-200/60 dark:border-white/10 bg-white/50 dark:bg-[#0A0A0A] backdrop-blur-xl">
      <div className="flex h-16 items-center px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
        <Send className="h-6 w-6 text-primary mr-3" />
        <span className="text-lg font-bold">ResumeFlow</span>
      </div>
      
      <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors
                ${isActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-zinc-800'
                }`}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          )
        })}
      </div>

      <div className="p-4 border-t dark:border-zinc-800 flex items-center justify-between">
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
  )
}
