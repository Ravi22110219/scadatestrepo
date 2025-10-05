"use client"


import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  CloudRain,
  Settings2,
  Users,
  Database,
  Cloud,
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react"
import { ConfigCheck } from "@/components/config-check"
import { startSession, joinSession } from "@/lib/api"


export default function Home() {
  const router = useRouter()
  const [joinSessionId, setJoinSessionId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isApiConfigured, setIsApiConfigured] = useState(false)


  useEffect(() => {
    if (typeof window !== "undefined") {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      setIsApiConfigured(!!apiUrl)
      console.log(" API configured:", !!apiUrl)
    }
  }, [])


  const handleStartSession = async () => {
    if (!isApiConfigured) {
      setError(
        "API URL is not configured. Please add NEXT_PUBLIC_API_URL to your environment variables in Project Settings (⚙️ icon → Environment Variables)",
      )
      return
    }


    setLoading(true)
    setError(null)


    try {
      console.log(" Starting session...")
      const response = await startSession()
      console.log(" Session started, ID:", response.sessionId)
      localStorage.setItem("sessionId", response.sessionId)
      localStorage.setItem("isController", "true")
      router.push("/controller")
    } catch (err) {
      console.error(" Start session error:", err)
      setError(err instanceof Error ? err.message : "Failed to start session")
    } finally {
      setLoading(false)
    }
  }


  const handleJoinSession = async () => {
    if (!joinSessionId.trim()) {
      setError("Please enter a session ID")
      return
    }


    if (!isApiConfigured) {
      setError(
        "API URL is not configured. Please add NEXT_PUBLIC_API_URL to your environment variables in Project Settings (⚙️ icon → Environment Variables)",
      )
      return
    }


    setLoading(true)
    setError(null)


    try {
      console.log(" Joining session:", joinSessionId.trim())
      const response = await joinSession(joinSessionId.trim())
      console.log(" Join response:", response)


      if (response.sessionId) {
        console.log(" Session exists, navigating to displays selection")
        localStorage.setItem("sessionId", response.sessionId)
        localStorage.setItem("isController", "false")
        router.push("/displays")
      } else {
        console.error(" Session does not exist")
        setError("Session not found. Please check the session ID and try again.")
      }
    } catch (err) {
      console.error(" Join session error:", err)
      setError(err instanceof Error ? err.message : "Failed to join session")
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="container mx-auto p-6 max-w-6xl">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <CloudRain className="h-12 w-12 text-primary" />
          <h1 className="text-5xl font-bold">SCADA Rainfall Monitoring</h1>
        </div>
        <p className="text-xl text-muted-foreground">Session-based multi-display monitoring system</p>
      </div>


      {/* Configuration Status */}
      {/* <div className="mb-8">
        <ConfigCheck />
      </div> */}


      {!isApiConfigured && (
        <Card className="mb-6 p-4 border-l-4 border-yellow-500 bg-yellow-500/10">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            <div>
              <p className="font-medium text-yellow-500">API URL Not Configured</p>
              <p className="text-sm text-muted-foreground mt-1">
                Please add NEXT_PUBLIC_API_URL to your environment variables in Project Settings (⚙️ icon → Environment
                Variables) to enable session management.
              </p>
            </div>
          </div>
        </Card>
      )}


      {/* Error Alert */}
      {error && (
        <Card className="mb-6 p-4 border-l-4 border-destructive bg-destructive/10">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <p className="font-medium text-destructive">{error}</p>
          </div>
        </Card>
      )}


      {/* Main Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Start Session (Controller) */}
        <Card className="p-8 border-border/50 bg-gradient-to-br from-primary/10 to-chart-1/10 backdrop-blur border-primary/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-lg bg-primary/20">
              <Settings2 className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-2xl font-bold">Start New Session</h2>
          </div>
          <p className="text-muted-foreground mb-6">
            Create a new monitoring session as the controller. You'll be able to upload and manage rainfall data that
            all viewer displays will see.
          </p>
          <ul className="space-y-2 mb-6 text-sm">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Generate unique session ID</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Upload rainfall measurements</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Manage affected cities data</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-2" />
              <span>Broadcast to all displays</span>
            </li>
          </ul>
          <Button size="lg" className="w-full" onClick={handleStartSession} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Starting...
              </>
            ) : (
              "Start Session as Controller"
            )}
          </Button>
        </Card>


        {/* Join Session (Viewer) */}
        <Card className="p-8 border-border/50 bg-gradient-to-br from-chart-3/10 to-chart-4/10 backdrop-blur border-chart-3/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-lg bg-chart-3/20">
              <Users className="h-8 w-8 text-chart-3" />
            </div>
            <h2 className="text-2xl font-bold">Join Existing Session</h2>
          </div>
          <p className="text-muted-foreground mb-6">
            Join an existing monitoring session as a viewer. Enter the session ID provided by the controller to see
            real-time rainfall data.
          </p>
          <div className="mb-6">
            <Label htmlFor="sessionId" className="text-sm font-semibold mb-2 block">
              Session ID
            </Label>
            <Input
              id="sessionId"
              type="text"
              placeholder="Enter session ID (UUID)"
              value={joinSessionId}
              onChange={(e) => setJoinSessionId(e.target.value)}
              className="text-lg h-12 mb-4"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleJoinSession()
                }
              }}
            />
          </div>
          <Button
            size="lg"
            variant="outline"
            className="w-full bg-transparent"
            onClick={handleJoinSession}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Joining...
              </>
            ) : (
              "Join Session as Viewer"
            )}
          </Button>
        </Card>
      </div>


      {/* System Architecture */}
      <Card className="p-8 mb-6 border-border/50 bg-card/50 backdrop-blur">
        <h2 className="text-2xl font-bold mb-6">System Architecture</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="p-4 rounded-lg bg-primary/10 inline-block mb-3">
              <Cloud className="h-8 w-8 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">AWS Lambda</h3>
            <p className="text-sm text-muted-foreground">
              Serverless functions handle session management and data operations with Node.js 22.x
            </p>
          </div>
          <div className="text-center">
            <div className="p-4 rounded-lg bg-chart-2/10 inline-block mb-3">
              <Database className="h-8 w-8 text-chart-2" />
            </div>
            <h3 className="font-semibold mb-2">DynamoDB</h3>
            <p className="text-sm text-muted-foreground">
              NoSQL database stores session data with unique IDs for multi-session support
            </p>
          </div>
          <div className="text-center">
            <div className="p-4 rounded-lg bg-chart-4/10 inline-block mb-3">
              <Activity className="h-8 w-8 text-chart-4" />
            </div>
            <h3 className="font-semibold mb-2">API Gateway</h3>
            <p className="text-sm text-muted-foreground">
              RESTful endpoints for session start, join, update, and polling operations
            </p>
          </div>
        </div>
      </Card>


      {/* How It Works */}
      <Card className="p-8 border-border/50 bg-card/50 backdrop-blur">
        <h2 className="text-2xl font-bold mb-4">How It Works</h2>
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
              <span className="font-bold text-primary">1</span>
            </div>
            <div>
              <h3 className="font-semibold mb-1">Controller starts a new session</h3>
              <p className="text-muted-foreground">
                Click "Start Session" to generate a unique session ID. Share this ID with viewers who want to monitor
                the same data.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
              <span className="font-bold text-primary">2</span>
            </div>
            <div>
              <h3 className="font-semibold mb-1">Viewers join using session ID</h3>
              <p className="text-muted-foreground">
                Viewers enter the session ID to connect. Multiple viewers can join the same session simultaneously.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
              <span className="font-bold text-primary">3</span>
            </div>
            <div>
              <h3 className="font-semibold mb-1">Controller uploads rainfall data</h3>
              <p className="text-muted-foreground">
                The controller inputs rainfall measurements, weather conditions, and affected cities. Data is stored in
                DynamoDB.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
              <span className="font-bold text-primary">4</span>
            </div>
            <div>
              <h3 className="font-semibold mb-1">All displays update automatically</h3>
              <p className="text-muted-foreground">
                Viewer displays poll the API every 5 seconds. All 5 displays show different aspects of the same rainfall
                data in real-time.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}



