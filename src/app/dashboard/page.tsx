import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  const userId = session.user.id

  const totalApplications = await prisma.application.count({ where: { userId } })
  const sentApplications = await prisma.application.count({ where: { userId, sentDate: { not: null } } })
  const failedApplications = await prisma.application.count({ where: { userId, status: "Failed" } })
  const pendingApplications = await prisma.application.count({ where: { userId, status: "Pending" } })
  const repliedApplications = await prisma.application.count({ where: { userId, status: "Replied" } })
  const followUpApplications = await prisma.application.count({ where: { userId, status: "FollowUp" } })
  const bouncedApplications = await prisma.application.count({ where: { userId, status: "Bounced" } })
  
  const successRate = totalApplications > 0 ? Math.round((sentApplications / totalApplications) * 100) : 0
  const replyRate = sentApplications > 0 ? ((repliedApplications / sentApplications) * 100).toFixed(1) : 0

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
        <p className="text-muted-foreground mt-2">Monitor your automated outreach and reply metrics.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/applications" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-slate-200/60 dark:border-white/10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl shadow-sm hover:shadow-lg transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold">{totalApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Sent" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-blue-200/50 dark:border-blue-900/30 bg-blue-50/30 dark:bg-blue-950/20 backdrop-blur-xl shadow-sm hover:shadow-blue-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-600/70 dark:text-blue-400/70">Emails Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-500">{sentApplications}</div>
              <p className="text-xs text-blue-600/60 dark:text-blue-400/60 mt-1 font-medium">{successRate}% of total queue</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Replied" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-green-200/50 dark:border-green-900/30 bg-green-50/30 dark:bg-green-950/20 backdrop-blur-xl shadow-sm hover:shadow-green-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-600/70 dark:text-green-400/70">Replies Received</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-green-600 dark:text-green-500">{repliedApplications}</div>
              <p className="text-xs text-green-600/60 dark:text-green-400/60 mt-1 font-medium">{replyRate}% reply rate</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/FollowUp" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-purple-200/50 dark:border-purple-900/30 bg-purple-50/30 dark:bg-purple-950/20 backdrop-blur-xl shadow-sm hover:shadow-purple-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-600/70 dark:text-purple-400/70">Follow-ups Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-purple-600 dark:text-purple-500">{followUpApplications}</div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/dashboard/metrics/Pending" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-yellow-200/50 dark:border-yellow-900/30 bg-yellow-50/30 dark:bg-yellow-950/20 backdrop-blur-xl shadow-sm hover:shadow-yellow-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-yellow-600/70 dark:text-yellow-400/70">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-500">{pendingApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Bounced" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-orange-200/50 dark:border-orange-900/30 bg-orange-50/30 dark:bg-orange-950/20 backdrop-blur-xl shadow-sm hover:shadow-orange-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-600/70 dark:text-orange-400/70">Bounced</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-500">{bouncedApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Failed" className="transition-all hover:scale-[1.02] hover:-translate-y-1">
          <Card className="h-full border-red-200/50 dark:border-red-900/30 bg-red-50/30 dark:bg-red-950/20 backdrop-blur-xl shadow-sm hover:shadow-red-500/10 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-red-600/70 dark:text-red-400/70">Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600 dark:text-red-500">{failedApplications}</div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
