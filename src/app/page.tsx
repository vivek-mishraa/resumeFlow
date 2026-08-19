import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail } from "lucide-react"
import { SignInButton } from "@/components/SignInButton"

export default async function Home() {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 p-4">
      {/* Premium Background Effects */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      <div className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-blue-500/20 blur-[120px] w-[600px] h-[300px]"></div>

      <Card className="relative z-10 mx-auto w-full max-w-md border-slate-800 bg-slate-900/50 shadow-2xl backdrop-blur-xl">
        <CardHeader className="space-y-1 text-center pb-8">
          <div className="flex justify-center mb-6">
            <div className="rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 p-4 shadow-lg shadow-blue-500/30">
              <Mail className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-extrabold tracking-tight text-white">ResumeFlow AI</CardTitle>
          <CardDescription className="text-slate-400 text-base">
            Your personal serverless outreach engine
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col space-y-4">
          <SignInButton />
          <p className="text-xs text-center text-slate-500 mt-6">
            Secure Google OAuth integration required to bypass spam limits via the Gmail API.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
