"use client"

import { useState } from "react"
import { Loader2, Save, Upload, FileText } from "lucide-react"
import { saveTemplatesAndSettings } from "@/app/actions/templates"

export function TemplatesClient({ templates, settings }: { templates: any[], settings: any }) {
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  // Find the required templates
  const initialTemplate = templates.find(t => t.type === 'INITIAL_EMAIL')
  const followupTemplate = templates.find(t => t.type === 'FOLLOW_UP')

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSaving(true)
    
    try {
      const formData = new FormData(e.currentTarget)
      if (initialTemplate) formData.append("initialId", initialTemplate.id)
      if (followupTemplate) formData.append("followupId", followupTemplate.id)
      
      await saveTemplatesAndSettings(formData)
      alert("Settings and Templates saved successfully!")
    } catch (err) {
      alert("Failed to save changes.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("/api/upload-resume", {
        method: "POST",
        body: formData,
      })
      if (res.ok) {
        window.location.reload()
      } else {
        alert("Upload failed")
      }
    } catch (err) {
      alert("Error uploading file")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Templates & Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your outreach emails and sending limits.</p>
      </div>

      <div className="border dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="px-6 py-4 border-b dark:border-zinc-800 bg-muted/30">
          <h2 className="text-lg font-semibold">Resume Attachment</h2>
          <p className="text-sm text-muted-foreground">Upload the PDF resume to be attached to your outreach emails.</p>
        </div>
        <div className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="p-2 bg-primary/10 text-primary rounded-md shrink-0">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">{settings?.resumeName || "No resume uploaded yet"}</p>
              <p className="text-xs text-muted-foreground">{settings?.resumeName ? "Ready to attach" : "Please upload a PDF file"}</p>
            </div>
          </div>
          
          <div className="relative">
            <input
              type="file"
              accept=".pdf"
              onChange={handleResumeUpload}
              disabled={isUploading}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <button
              disabled={isUploading}
              className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-md shadow hover:bg-secondary/90 disabled:opacity-50 text-sm"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {settings?.resumeName ? "Replace Resume" : "Upload Resume"}
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        
        {/* Initial Email Section */}
        <div className="border dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-6 py-4 border-b dark:border-zinc-800 bg-muted/30">
            <h2 className="text-lg font-semibold">Initial Email Template</h2>
            <p className="text-sm text-muted-foreground">This is the first email sent to new contacts.</p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Subject</label>
              <input 
                required 
                name="initialSubject" 
                defaultValue={initialTemplate?.subject}
                type="text" 
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Body</label>
              <textarea 
                required 
                name="initialBody" 
                defaultValue={initialTemplate?.body}
                rows={6} 
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary font-mono text-sm" 
              />
              <p className="text-xs text-muted-foreground mt-1">Available variables: {`{company}, {jobTitle}`}</p>
            </div>
          </div>
        </div>

        {/* Follow-up Email Section */}
        <div className="border dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-6 py-4 border-b dark:border-zinc-800 bg-muted/30">
            <h2 className="text-lg font-semibold">Follow-up Template</h2>
            <p className="text-sm text-muted-foreground">This is sent if the initial email receives no response.</p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Subject</label>
              <input 
                required 
                name="followupSubject" 
                defaultValue={followupTemplate?.subject}
                type="text" 
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Body</label>
              <textarea 
                required 
                name="followupBody" 
                defaultValue={followupTemplate?.body}
                rows={6} 
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary font-mono text-sm" 
              />
              <p className="text-xs text-muted-foreground mt-1">Available variables: {`{company}, {jobTitle}`}</p>
            </div>
          </div>
        </div>

        {/* Limits Section */}
        <div className="border dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-6 py-4 border-b dark:border-zinc-800 bg-muted/30">
            <h2 className="text-lg font-semibold">Sending Limits & Throttling</h2>
            <p className="text-sm text-muted-foreground">Control how fast your worker sends emails to avoid spam filters.</p>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">Daily Send Limit</label>
              <input 
                required 
                name="dailyLimit" 
                defaultValue={settings?.dailyLimit || 100}
                type="number" 
                min="1"
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Delay Between Emails (Seconds)</label>
              <input 
                required 
                name="delaySeconds" 
                defaultValue={settings?.delaySeconds || 30}
                type="number" 
                min="1"
                className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary" 
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button 
            type="submit" 
            disabled={isSaving} 
            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-md text-sm font-medium shadow hover:bg-primary/90 transition-colors"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save All Changes
          </button>
        </div>
      </form>
    </div>
  )
}
