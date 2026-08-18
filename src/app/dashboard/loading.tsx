import { Loader2 } from "lucide-react"

export default function Loading() {
  return (
    <div className="h-[70vh] w-full flex flex-col items-center justify-center space-y-6">
      <div className="relative flex items-center justify-center">
        <div className="absolute h-16 w-16 rounded-full border-4 border-primary/20 animate-ping" />
        <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
      </div>
      <div className="space-y-2 text-center">
        <h2 className="text-xl font-semibold text-foreground animate-pulse">Loading...</h2>
        <p className="text-sm text-muted-foreground">Fetching your dashboard data</p>
      </div>
    </div>
  )
}
