import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function MetricsPage({ params }: { params: { status: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  const status = decodeURIComponent(params.status)

  const applications = await prisma.application.findMany({
    where: { 
      userId: session.user.id,
      ...(status === 'Sent' ? { sentDate: { not: null } } : { status: status })
    },
    orderBy: { createdAt: 'desc' }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link 
          href="/dashboard" 
          className="p-2 hover:bg-muted rounded-md transition-colors"
          title="Back to Dashboard"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{status} Applications</h1>
          <p className="text-muted-foreground mt-1">
            {status === 'Sent' 
              ? `Found ${applications.length} applications that have been sent.`
              : `Found ${applications.length} applications with status ${status}.`}
          </p>
        </div>
      </div>

      <div className="border dark:border-zinc-800 rounded-md bg-white dark:bg-zinc-900 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Company</th>
              <th className="px-6 py-3 font-medium">Job Title</th>
              
              {/* Conditional columns based on status */}
              {status === 'Replied' && <th className="px-6 py-3 font-medium">Time Received</th>}
              {status === 'FollowUp' && <th className="px-6 py-3 font-medium">Time Followed Up</th>}
              {status === 'Failed' && <th className="px-6 py-3 font-medium">Error Reason</th>}
              
              {status !== 'Replied' && status !== 'Failed' && status !== 'FollowUp' && (
                <th className="px-6 py-3 font-medium text-right">Last Updated</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {applications.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                  No {status} applications found.
                </td>
              </tr>
            ) : (
              applications.map((app) => (
                <tr key={app.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{app.emailAddress}</td>
                  <td className="px-6 py-4 text-muted-foreground">{app.companyName}</td>
                  <td className="px-6 py-4 text-muted-foreground">{app.jobTitle || '-'}</td>
                  
                  {/* Conditional data based on status */}
                  {status === 'Replied' && (
                    <td className="px-6 py-4 text-muted-foreground">
                      {app.repliedAt ? new Date(app.repliedAt).toLocaleString() : new Date(app.updatedAt).toLocaleString()}
                    </td>
                  )}
                  {status === 'FollowUp' && (
                    <td className="px-6 py-4 text-muted-foreground">
                      {app.lastFollowUpAt ? new Date(app.lastFollowUpAt).toLocaleString() : new Date(app.updatedAt).toLocaleString()}
                    </td>
                  )}
                  {status === 'Failed' && (
                    <td className="px-6 py-4 text-red-600 max-w-[300px] truncate">
                      {app.errorMessage || 'Unknown error'}
                    </td>
                  )}
                  
                  {status !== 'Replied' && status !== 'Failed' && status !== 'FollowUp' && (
                    <td className="px-6 py-4 text-right text-muted-foreground">
                      {new Date(app.updatedAt).toLocaleDateString()}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
