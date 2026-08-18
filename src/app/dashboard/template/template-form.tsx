"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

export function TemplateForm({ initialSettings }: { initialSettings: any }) {
  const [subject, setSubject] = useState(initialSettings.emailSubject)
  const [body, setBody] = useState(initialSettings.emailBody)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailSubject: subject, emailBody: body })
      })
      if (!res.ok) throw new Error("Failed to save")
      toast.success("Template saved successfully")
    } catch (e) {
      toast.error("Failed to save template")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editor</CardTitle>
        <CardDescription>Edit your subject line and email body</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input 
            id="subject" 
            value={subject} 
            onChange={e => setSubject(e.target.value)} 
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="body">Body</Label>
          <Textarea 
            id="body" 
            className="min-h-[300px]" 
            value={body} 
            onChange={e => setBody(e.target.value)} 
          />
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Template"}
        </Button>
      </CardFooter>
    </Card>
  )
}
