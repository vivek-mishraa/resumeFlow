"use client"

import { useState } from "react"
import { Plus, MoreHorizontal, Send, Loader2, X } from "lucide-react"
import { createCampaign } from "@/app/actions/campaigns"

export function CampaignsClient({ campaigns }: { campaigns: any[] }) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSaving(true)
    
    try {
      const formData = new FormData(e.currentTarget)
      await createCampaign(formData)
      setIsModalOpen(false)
    } catch (err) {
      alert("Failed to create campaign.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground mt-2">Group your applications by specific outreach targets.</p>
        </div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md shadow hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="border border-dashed dark:border-zinc-800 rounded-lg p-12 text-center text-muted-foreground">
          <Send className="h-12 w-12 mx-auto mb-4 opacity-20" />
          <h3 className="text-lg font-medium text-foreground mb-1">No campaigns found</h3>
          <p>Create a campaign to organize your imported contacts and templates.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {campaigns.map(campaign => {
            const colorClass = 
              campaign.status === 'Active' ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
              campaign.status === 'Paused' ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" :
              "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"

            return (
              <div key={campaign.id} className="border dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900 p-6 space-y-4 hover:border-primary dark:hover:border-primary transition-colors cursor-pointer flex flex-col justify-between min-h-[160px]">
                <div className="flex items-center justify-between">
                  <div className={`px-2 py-1 rounded-md text-xs font-semibold ${colorClass}`}>
                    {campaign.status}
                  </div>
                  <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg truncate">{campaign.name}</h3>
                  <p className="text-sm text-muted-foreground">{campaign._count.applications} Contacts</p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-zinc-950 border dark:border-zinc-800 rounded-lg p-6 max-w-sm w-full shadow-lg">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">New Campaign</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Campaign Name</label>
                <input required name="name" type="text" placeholder="e.g. Q3 Software Engineers" className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary" />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select name="status" className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md outline-none focus:border-primary">
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border dark:border-zinc-800 rounded-md text-sm hover:bg-muted">Cancel</button>
                <button type="submit" disabled={isSaving} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90">
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
