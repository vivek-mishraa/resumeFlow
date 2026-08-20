"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { toast } from "sonner"
import { Send, Loader2 } from "lucide-react"

export function QuickSendForm() {
  const [isSending, setIsSending] = useState(false)
  const [formData, setFormData] = useState({
    emailAddress: "",
    companyName: "",
    website: "",
    location: ""
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.emailAddress) {
      toast.error("Email address is required")
      return
    }

    setIsSending(true)
    try {
      const res = await fetch("/api/quick-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      })

      const data = await res.json()

      if (data.status === "success") {
        toast.success(`Resume sent to ${formData.emailAddress}!`)
        setFormData({ emailAddress: "", companyName: "", website: "", location: "" })
      } else {
        toast.error(`Failed: ${data.error || "Unknown error"}`)
      }
    } catch (error) {
      toast.error("An error occurred while sending")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Quick Send Resume</CardTitle>
        <CardDescription>
          Send an email instantly without adding it to an Excel sheet. 
          Your saved email template and resume will be used.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSend}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="emailAddress">Email Address (Required)</Label>
            <Input 
              id="emailAddress" 
              name="emailAddress" 
              type="email" 
              required
              placeholder="e.g. hr@company.com" 
              value={formData.emailAddress} 
              onChange={handleChange}
              disabled={isSending}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="companyName">Company Name (Optional)</Label>
            <Input 
              id="companyName" 
              name="companyName" 
              placeholder="e.g. Google" 
              value={formData.companyName} 
              onChange={handleChange}
              disabled={isSending}
            />
            <p className="text-xs text-muted-foreground">Will replace {'{company}'} in your template</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="website">Website (Optional)</Label>
              <Input 
                id="website" 
                name="website" 
                placeholder="e.g. www.google.com" 
                value={formData.website} 
                onChange={handleChange}
                disabled={isSending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location (Optional)</Label>
              <Input 
                id="location" 
                name="location" 
                placeholder="e.g. Remote / London" 
                value={formData.location} 
                onChange={handleChange}
                disabled={isSending}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full flex gap-2" disabled={isSending}>
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {isSending ? "Sending..." : "Send Now"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
