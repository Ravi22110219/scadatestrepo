
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ProtectedRoute } from "@/components/protected-route"
import { BarChart3, Map, Gauge, TrendingUp, AlertTriangle, ArrowRight, Copy, CheckCircle2 } from "lucide-react"

function DisplaySelectionContent() {
  const router = useRouter()
  const [sessionId, setSessionId] = useState<string>("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const id = localStorage.getItem("sessionId")
    if (id) {
      setSessionId(id)
    }
  }, [])

  const copySessionId = () => {
    navigator.clipboard.writeText(sessionId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const displays = [
    {
      id: 1,
      title: "Overview Dashboard",
      description: "Comprehensive rainfall metrics with real-time gauges and key statistics",
      icon: Gauge,
      color: "from-blue-500/20 to-cyan-500/20",
      borderColor: "border-blue-500/50",
      path: "/display-1",
    },
    {
      id: 2,
      title: "Regional Map",
      description: "Geographic visualization of affected cities with status indicators",
      icon: Map,
      color: "from-green-500/20 to-emerald-500/20",
      borderColor: "border-green-500/50",
      path: "/display-2",
    },
    {
      id: 3,
      title: "Analytics Charts",
      description: "Detailed charts showing rainfall trends, forecasts, and comparisons",
      icon: BarChart3,
      color: "from-purple-500/20 to-pink-500/20",
      borderColor: "border-purple-500/50",
      path: "/display-3",
    },
    {
      id: 4,
      title: "Forecast View",
      description: "Weather predictions and rainfall forecasts for the next 24 hours",
      icon: TrendingUp,
      color: "from-orange-500/20 to-yellow-500/20",
      borderColor: "border-orange-500/50",
      path: "/display-4",
    },
    {
      id: 5,
      title: "Alert Monitor",
      description: "Critical alerts and warnings for high-risk areas and conditions",
      icon: AlertTriangle,
      color: "from-red-500/20 to-rose-500/20",
      borderColor: "border-red-500/50",
      path: "/display-5",
    },
  ]

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Select Display</h1>
        <p className="text-muted-foreground mb-4">Choose which monitoring display you want to view</p>

        {sessionId && (
          <Card className="p-4 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium mb-1">Connected to Session</p>
                <p className="font-mono text-sm text-muted-foreground">{sessionId}</p>
              </div>
              <Button variant="outline" size="sm" onClick={copySessionId}>
                {copied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy ID
                  </>
                )}
              </Button>
            </div>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displays.map((display) => {
          const Icon = display.icon;
          return (
            <Card
              key={display.id}
              className={`p-6 border-2 ${display.borderColor} bg-gradient-to-br ${display.color} hover:shadow-lg transition-all cursor-pointer group`}
              onClick={() => router.push(display.path)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg bg-gradient-to-br ${display.color}`}>
                  <Icon className="h-8 w-8" />
                </div>
                <ArrowRight className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <h3 className="text-xl font-bold mb-2">{display.title}</h3>
              <p className="text-sm text-muted-foreground mb-4">{display.description}</p>
              <Button variant="outline" className="w-full bg-transparent" onClick={() => router.push(display.path)}>
                Open Display {display.id}
              </Button>
            </Card>
          )
        })}
      </div>

      <div className="mt-8 text-center">
        <Button variant="ghost" onClick={() => router.push("/")}>
          Back to Home
        </Button>
      </div>
    </div>
  )
}

export default function DisplaysPage() {
  return (
    <ProtectedRoute>
      <DisplaySelectionContent />
    </ProtectedRoute>
  )
}
