import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/auth"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { TemplateForm } from "./template-form"

export default async function TemplatePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null

  // Ensure settings exist
  let settings = await prisma.settings.findUnique({
    where: { userId: session.user.id }
  })
  
  if (!settings) {
    settings = await prisma.settings.create({
      data: { userId: session.user.id }
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Email Template</h1>
        <p className="text-muted-foreground">Customize the email that will be sent to companies.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TemplateForm initialSettings={settings} />

        <Card>
          <CardHeader>
            <CardTitle>Available Variables</CardTitle>
            <CardDescription>Use these in your subject and body</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-4 space-y-2 text-sm">
              <li><strong>{`{company}`}</strong> - Company Name</li>
              <li><strong>{`{website}`}</strong> - Website</li>
              <li><strong>{`{location}`}</strong> - Location</li>
              <li><strong>{`{email}`}</strong> - Email Address</li>
            </ul>
            <div className="mt-8">
              <h4 className="font-medium mb-2">Example Preview</h4>
              <div className="p-4 bg-muted rounded-md text-sm whitespace-pre-wrap">
                <strong>Subject:</strong> Flutter Developer Application - ABC Technologies{"\n\n"}
                <strong>Body:</strong>{"\n"}
                Hello Hiring Team,{"\n\n"}
                I am writing to express my interest in Flutter Developer opportunities at ABC Technologies.{"\n\n"}
                Please find my resume attached.{"\n\n"}
                Regards{"\n"}
                Vivek Mishra
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
