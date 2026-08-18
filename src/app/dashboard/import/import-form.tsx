"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { FileSpreadsheet, Upload } from "lucide-react"
import { useRouter } from "next/navigation"

export function ImportForm() {
  const [isUploading, setIsUploading] = useState(false)
  const router = useRouter()

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== "xlsx" && ext !== "xls") {
      toast.error("Please upload an Excel file (.xlsx, .xls)")
      return
    }

    setIsUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        body: formData
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || "Upload failed")
      }
      
      if (data.count === 0) {
        toast.warning("No valid rows found. Check column headers ('Company' and 'Email').")
      } else {
        toast.success(`Successfully imported ${data.count} companies`)
      }
      router.refresh()
    } catch (error: any) {
      toast.error(`Failed to import: ${error.message}`)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Excel File</CardTitle>
        <CardDescription>
          Your Excel file must contain "Company Name" and "Email Address" columns.
          Warning: Uploading a new file will replace your current pending queue.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center w-full">
          <label htmlFor="excel-file" className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/100 transition-colors">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <FileSpreadsheet className="w-8 h-8 mb-4 text-muted-foreground" />
              <p className="mb-2 text-sm text-muted-foreground">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">XLSX, XLS (Max 10MB)</p>
            </div>
            <input 
              id="excel-file" 
              type="file" 
              className="hidden" 
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
        </div>
        {isUploading && (
          <div className="mt-4 flex items-center justify-center text-sm text-muted-foreground">
            <Upload className="mr-2 h-4 w-4 animate-bounce" />
            Uploading and parsing Excel file...
          </div>
        )}
      </CardContent>
    </Card>
  )
}
