"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Upload, Play, Clock, MoreHorizontal, Loader2, Calendar as CalendarIcon } from "lucide-react"

export function ApplicationsClient({ applications }: { applications: any[] }) {
  const [isUploading, setIsUploading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedTime, setSelectedTime] = useState("")
  const [startRow, setStartRow] = useState<string>("")
  const [endRow, setEndRow] = useState<string>("")
  const [isScheduling, setIsScheduling] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const router = useRouter()

  // Auto-refresh the page every 3 seconds if there are active tasks in the queue
  useEffect(() => {
    const hasActiveTasks = applications.some(app => app.status === 'Queued' || app.status === 'Scheduled')
    if (!hasActiveTasks) return

    const interval = setInterval(() => {
      router.refresh()
    }, 3000)

    return () => clearInterval(interval)
  }, [applications, router])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("/api/import", {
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

  const handleStartQueue = async (mode: 'instant' | 'scheduled') => {
    if (mode === 'scheduled' && !selectedTime) {
      alert("Please select a time!")
      return
    }

    let applicationIds: string[] | undefined = undefined;
    if (startRow || endRow) {
      const startIdx = startRow ? Math.max(0, parseInt(startRow) - 1) : 0;
      const endIdx = endRow ? parseInt(endRow) : applications.length;
      
      const selectedApps = applications.slice(startIdx, endIdx).filter(a => a.status === 'Pending');
      if (selectedApps.length === 0) {
        alert("No pending applications found in the selected range.");
        return;
      }
      applicationIds = selectedApps.map(a => a.id);
    }

    setIsScheduling(true)
    try {
      const res = await fetch("/api/queue/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          mode, 
          scheduledAt: selectedTime ? new Date(selectedTime).toISOString() : undefined, 
          applicationIds 
        }),
      })
      if (res.ok) {
        setIsModalOpen(false)
        window.location.reload()
      } else {
        alert("Failed to start queue")
      }
    } catch (err) {
      alert("Error starting queue")
    } finally {
      setIsScheduling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Applications</h1>
          <p className="text-muted-foreground mt-2">Manage your outreach queue and import contacts.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <button
              disabled={isUploading}
              className="flex w-full items-center justify-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-md shadow hover:bg-secondary/90 disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Import
            </button>
          </div>

          <button
            onClick={async () => {
              if (window.confirm("Are you sure you want to clear your entire applications list? This cannot be undone.")) {
                try {
                  const { clearApplications } = await import('@/app/actions/applications')
                  await clearApplications()
                  window.location.reload()
                } catch(e) {
                  alert("Failed to clear list")
                }
              }
            }}
            className="flex flex-1 md:flex-none items-center justify-center gap-2 px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-md shadow hover:bg-red-200 dark:hover:bg-red-900/50"
          >
            Clear List
          </button>
          
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex w-full md:w-auto items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md shadow hover:bg-primary/90"
          >
            <Play className="h-4 w-4" />
            Start Queue
          </button>
        </div>
      </div>

      <div className="border dark:border-zinc-800 rounded-md bg-white dark:bg-zinc-900 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[800px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-6 py-3 font-medium">Company</th>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Job Title</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {applications.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                  No applications found. Import an Excel file to get started.
                </td>
              </tr>
            ) : (
              applications.map((app) => (
                <tr key={app.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{app.companyName}</td>
                  <td className="px-6 py-4 text-muted-foreground">{app.emailAddress}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium
                      ${app.status === 'Sent' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                        app.status === 'Replied' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        app.status === 'Failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                        'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{app.jobTitle || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={async () => {
                        setActionLoadingId(`send-${app.id}`)
                        try {
                          const { sendNow } = await import('@/app/actions/applications')
                          await sendNow(app.id)
                          window.location.reload()
                        } catch(e) {
                          alert("Failed to send")
                        } finally {
                          setActionLoadingId(null)
                        }
                      }}
                      disabled={actionLoadingId !== null}
                      className="text-xs px-3 py-1.5 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 mr-2 disabled:opacity-50 inline-flex items-center"
                    >
                      {actionLoadingId === `send-${app.id}` && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                      Send Now
                    </button>
                    <button 
                      onClick={async () => {
                        setActionLoadingId(`follow-${app.id}`)
                        try {
                          const { sendFollowUpNow } = await import('@/app/actions/applications')
                          await sendFollowUpNow(app.id)
                          alert("Follow-up sent successfully!")
                          window.location.reload()
                        } catch(e: any) {
                          alert(e.message || "Failed to send follow-up")
                        } finally {
                          setActionLoadingId(null)
                        }
                      }}
                      disabled={(app.status !== 'Sent' && app.status !== 'Replied') || actionLoadingId !== null}
                      className="text-xs px-3 py-1.5 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed mr-2 inline-flex items-center"
                    >
                      {actionLoadingId === `follow-${app.id}` && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                      Follow-up
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-zinc-950 border dark:border-zinc-800 rounded-lg p-6 max-w-md w-full shadow-lg">
            <h2 className="text-xl font-bold mb-4">Start Outreach Queue</h2>
            <p className="text-sm text-muted-foreground mb-6">
              How would you like to process the {applications.filter(a => a.status === 'Pending').length} pending applications?
            </p>

            <div className="flex gap-4 mb-6">
              <div>
                <label className="block text-xs font-medium mb-1 text-muted-foreground">Start Row (Optional)</label>
                <input 
                  type="number" 
                  min="1"
                  placeholder="e.g. 1" 
                  value={startRow} 
                  onChange={(e) => setStartRow(e.target.value)}
                  className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-muted-foreground">End Row (Optional)</label>
                <input 
                  type="number" 
                  min="1"
                  placeholder={`e.g. ${applications.length}`} 
                  value={endRow} 
                  onChange={(e) => setEndRow(e.target.value)}
                  className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            
            <div className="space-y-4 mb-6">
              <button 
                onClick={() => handleStartQueue('instant')}
                disabled={isScheduling}
                className="w-full flex items-center gap-3 p-4 border dark:border-zinc-800 rounded-md hover:border-primary transition-colors text-left disabled:opacity-50"
              >
                <div className="p-2 bg-primary/10 text-primary rounded-full">
                  {isScheduling ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="font-medium">Instant Start</h3>
                  <p className="text-xs text-muted-foreground">Begin sending immediately</p>
                </div>
              </button>

              <div className="p-4 border dark:border-zinc-800 rounded-md">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium">Schedule for later</h3>
                    <p className="text-xs text-muted-foreground">Worker processes in background</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <input 
                    type="datetime-local" 
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="w-full p-2 border dark:border-zinc-700 bg-transparent rounded-md text-sm outline-none focus:border-primary"
                  />
                  <button 
                    onClick={() => handleStartQueue('scheduled')}
                    disabled={isScheduling}
                    className="px-3 py-2 bg-primary text-primary-foreground rounded-md text-sm whitespace-nowrap hover:bg-primary/90 disabled:opacity-50 flex items-center"
                  >
                    {isScheduling && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                    Schedule
                  </button>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsModalOpen(false)}
              className="w-full py-2 border dark:border-zinc-800 rounded-md text-sm hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
