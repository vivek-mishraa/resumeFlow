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
        <Link href="/dashboard/applications" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Sent" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Emails Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-500">{sentApplications}</div>
              <p className="text-xs text-muted-foreground mt-1">{successRate}% of total queue</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Replied" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full border-green-200 dark:border-green-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Replies Received</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 dark:text-green-500">{repliedApplications}</div>
              <p className="text-xs text-muted-foreground mt-1">{replyRate}% reply rate</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/FollowUp" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full border-purple-200 dark:border-purple-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Follow-ups Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-500">{followUpApplications}</div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/dashboard/metrics/Pending" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-500">{pendingApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Bounced" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Bounced</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-500">{bouncedApplications}</div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/metrics/Failed" className="transition-transform hover:scale-[1.02]">
          <Card className="h-full border-red-200 dark:border-red-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{failedApplications}</div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
