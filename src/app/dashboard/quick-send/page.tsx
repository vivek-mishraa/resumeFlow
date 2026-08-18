import { QuickSendForm } from "./quick-send-form"
import { getServerSession } from "next-auth/next"
import { authOptions, prisma } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function QuickSendPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect("/")

  const settings = await prisma.settings.findUnique({
    where: { userId: session.user.id }
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Quick Send</h1>
        <p className="text-muted-foreground">
          Instantly fire off your resume to a single contact.
        </p>
      </div>

      {!settings?.resumeName ? (
        <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg border border-yellow-200 max-w-2xl mx-auto w-full">
          <p className="font-semibold">No resume attached!</p>
          <p className="text-sm">Please go to Settings and attach your PDF resume first.</p>
        </div>
      ) : (
        <QuickSendForm />
      )}
    </div>
  )
}
