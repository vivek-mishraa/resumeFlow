"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { toast } from "sonner"
import { Play, Square, Pause, RotateCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function QueueController({ settings }: { settings: any }) {
  const [isRunning, setIsRunning] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [currentCompany, setCurrentCompany] = useState<string | null>(null)
  
  const [batchLimit, setBatchLimit] = useState<number | "">("")
  const [sentInBatch, setSentInBatch] = useState(0)

  const batchLimitRef = useRef<number | "">(batchLimit)
  batchLimitRef.current = batchLimit

  const sentInBatchRef = useRef(sentInBatch)
  
  const router = useRouter()
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const runningRef = useRef(isRunning)
  runningRef.current = isRunning

  async function processNext(action = "next") {
    if (!runningRef.current && action !== "retry") return

    try {
      const res = await fetch("/api/send-next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      })
      
      const data = await res.json()
      
      if (data.status === "empty") {
        toast.info("Queue is empty")
        stopQueue()
        return
      }
      
      if (data.status === "limit_reached") {
        toast.warning("Daily limit reached")
        stopQueue()
        return
      }
      
      if (data.status === "failed") {
        toast.error(`Failed to send to ${data.application.companyName}`)
      } else {
        toast.success(`Sent to ${data.application.companyName}`)
      }
      
      setCurrentCompany(data.application.companyName)
      router.refresh()
      
      if (action !== "retry") {
        sentInBatchRef.current += 1
        setSentInBatch(sentInBatchRef.current)
      }

      if (runningRef.current) {
        if (typeof batchLimitRef.current === "number" && batchLimitRef.current > 0 && sentInBatchRef.current >= batchLimitRef.current) {
          toast.success(`Batch limit of ${batchLimitRef.current} reached. Queue stopped.`)
          stopQueue()
        } else {
          startCountdown()
        }
      }
    } catch (e) {
      toast.error("An error occurred processing the queue")
      stopQueue()
    }
  }

  function startCountdown() {
    let timeLeft = settings.delaySeconds || 5
    setCountdown(timeLeft)
    
    if (timerRef.current) clearInterval(timerRef.current)
    
    timerRef.current = setInterval(() => {
      timeLeft -= 1
      setCountdown(timeLeft)
      
      if (timeLeft <= 0) {
        clearInterval(timerRef.current!)
        processNext()
      }
    }, 1000)
  }

  function startQueue() {
    if (typeof batchLimit === "number" && batchLimit <= 0) {
      toast.error("Please enter a valid number greater than 0")
      return
    }
    
    setIsRunning(true)
    runningRef.current = true
    setSentInBatch(0)
    sentInBatchRef.current = 0
    toast.info("Queue started")
    processNext()
  }

  function stopQueue() {
    setIsRunning(false)
    setCountdown(0)
    if (timerRef.current) clearInterval(timerRef.current)
    toast.info("Queue stopped")
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Queue Controller</CardTitle>
        <CardDescription>
          Emails are sent automatically based on your delay settings ({settings.delaySeconds}s).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 bg-muted rounded-lg p-4 flex flex-col justify-center items-center h-24">
            <span className="text-sm text-muted-foreground mb-1">Status</span>
            <span className={`text-lg font-bold ${isRunning ? "text-primary" : "text-muted-foreground"}`}>
              {isRunning ? "Running" : "Stopped"}
            </span>
          </div>
          
          <div className="flex-1 bg-muted rounded-lg p-4 flex flex-col justify-center items-center h-24">
            <span className="text-sm text-muted-foreground mb-1">Current Task</span>
            <span className="text-lg font-semibold truncate max-w-[200px]" title={currentCompany || "Idle"}>
              {currentCompany || "Idle"}
            </span>
          </div>
          
          <div className="flex-1 bg-muted rounded-lg p-4 flex flex-col justify-center items-center h-24">
            <span className="text-sm text-muted-foreground mb-1">Next Send In</span>
            <span className="text-2xl font-bold font-mono">
              {countdown > 0 ? `${countdown}s` : "--"}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t">
          <Label htmlFor="batch-limit">Stop Automatically After Sending (Optional)</Label>
          <div className="flex items-center gap-4">
            <Input 
              id="batch-limit"
              type="number"
              min="1"
              placeholder="e.g. 30"
              value={batchLimit}
              onChange={(e) => setBatchLimit(e.target.value ? parseInt(e.target.value) : "")}
              disabled={isRunning}
              className="max-w-[200px]"
            />
            {isRunning && typeof batchLimit === "number" && batchLimit > 0 && (
              <span className="text-sm text-muted-foreground font-medium">
                Sent {sentInBatch} of {batchLimit}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Leave blank to run continuously until the queue is empty.
          </p>
        </div>
      </CardContent>
      <CardFooter className="flex gap-4">
        {!isRunning ? (
          <Button onClick={startQueue} className="w-full flex gap-2">
            <Play className="h-4 w-4" /> Start Queue
          </Button>
        ) : (
          <Button onClick={stopQueue} variant="secondary" className="w-full flex gap-2">
            <Square className="h-4 w-4" /> Stop Queue
          </Button>
        )}
        <Button onClick={() => processNext("retry")} variant="outline" className="w-full flex gap-2" disabled={isRunning}>
          <RotateCw className="h-4 w-4" /> Retry Failed Once
        </Button>
      </CardFooter>
    </Card>
  )
}
