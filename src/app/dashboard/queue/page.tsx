import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { QueueController } from "./queue-controller"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default async function QueuePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null

  let settings = await prisma.settings.findUnique({
    where: { userId: session.user.id }
  })
  
  if (!settings) {
    return <div>Please configure your settings first.</div>
  }

  if (settings.delaySeconds === 30) {
    settings = await prisma.settings.update({
      where: { id: settings.id },
      data: { delaySeconds: 5 }
    })
  }

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id, status: { in: ["Pending", "Failed"] } },
    orderBy: { createdAt: 'asc' },
    take: 50
  })

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sending Queue</h1>
        <p className="text-muted-foreground">Manage your automated email sending process.</p>
      </div>

      <QueueController settings={settings} />

      {applications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Next Up in Queue</CardTitle>
            <CardDescription>The next 50 applications waiting to be processed.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map(app => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">{app.companyName}</TableCell>
                    <TableCell>{app.emailAddress}</TableCell>
                    <TableCell>{app.location || "-"}</TableCell>
                    <TableCell>{app.status}</TableCell>
                    <TableCell>{app.attempts}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
