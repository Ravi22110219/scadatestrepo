"use client"


import type React from "react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CloudRain,
  MapPin,
  Clock,
  Wind,
  Droplets,
  Thermometer,
  AlertCircle,
  CheckCircle2,
  Home,
  Plus,
  Trash2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Copy,
} from "lucide-react"
import {
  updateScadaData,
  listSessions,
  deleteSession,
  type ScadaData,
  type City,
  type SessionListItem,
} from "@/lib/api"
import { ConfigCheck } from "@/components/config-check"
import { useSession } from "@/contexts/session-context"
import { formatDistanceToNow } from "date-fns"


export default function ControllerDisplay() {
  const { broadcastUpdate, sessionId } = useSession()


  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [sessionsExpanded, setSessionsExpanded] = useState(false)
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null)


  const [data, setData] = useState<ScadaData>({
    rainfall: 0,
    duration: 0,
    intensity: 0,
    region: "",
    cities: [],
    windSpeed: 0,
    humidity: 0,
    temperature: 0,
  })


  const [newCity, setNewCity] = useState<City>({
    name: "",
    rainfall: 0,
    population: 0,
    status: "safe",
  })


  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)


  const loadSessions = async () => {
    setLoadingSessions(true)
    try {
      const response = await listSessions()
      setSessions(response.sessions)
    } catch (err) {
      console.error("[v0] Failed to load sessions:", err)
    } finally {
      setLoadingSessions(false)
    }
  }


  useEffect(() => {
    loadSessions()
  }, [])


  const handleDeleteSession = async () => {
    if (!sessionToDelete) return


    try {
      await deleteSession(sessionToDelete)
      setSessions(sessions.filter((s) => s.sessionId !== sessionToDelete))
      setDeleteDialogOpen(false)
      setSessionToDelete(null)
      setStatus({
        type: "success",
        message: "Session deleted successfully",
      })
    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete session",
      })
    }
  }


  const copySessionId = (id: string) => {
    navigator.clipboard.writeText(id)
    setStatus({
      type: "success",
      message: "Session ID copied to clipboard",
    })
  }


  const getSessionStatus = (session: SessionListItem) => {
    if (!session.expiresAt) return "active"
    const now = Math.floor(Date.now() / 1000)
    if (session.expiresAt < now) return "expired"
    return "active"
  }


  const handleRainfallChange = (value: number) => {
    const newRainfall = value
    const intensity = data.duration > 0 ? newRainfall / data.duration : 0
    setData((prev) => ({ ...prev, rainfall: newRainfall, intensity }))
  }


  const handleDurationChange = (value: number) => {
    const newDuration = value
    const intensity = newDuration > 0 ? data.rainfall / newDuration : 0
    setData((prev) => ({
      ...prev,
      duration: newDuration,
      intensity,
    }))
  }


  const handleInputChange = (field: keyof Omit<ScadaData, "cities" | "intensity">, value: string | number) => {
    setData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }


  const addCity = () => {
    if (newCity.name && newCity.rainfall >= 0 && newCity.population > 0) {
      const status =
        newCity.rainfall >= 100
          ? "critical"
          : newCity.rainfall >= 50
            ? "danger"
            : newCity.rainfall >= 25
              ? "warning"
              : "safe"


      setData((prev) => ({
        ...prev,
        cities: [...prev.cities, { ...newCity, status }],
      }))
      setNewCity({ name: "", rainfall: 0, population: 0, status: "safe" })
    }
  }


  const removeCity = (index: number) => {
    setData((prev) => ({
      ...prev,
      cities: prev.cities.filter((_, i) => i !== index),
    }))
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus(null)


    try {
      await updateScadaData(data)
      broadcastUpdate()
      setStatus({
        type: "success",
        message: "Rainfall data updated successfully - All displays will update automatically",
      })
    } catch (error) {
      setStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to update data",
      })
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <Home className="h-4 w-4" />
            Back to Home
          </Button>
        </Link>
      </div>


  


      {sessionId && (
        <Card className="p-4 mb-6 border-l-4 border-primary bg-primary/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Current Session ID</p>
              <p className="font-mono text-lg font-semibold">{sessionId}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => copySessionId(sessionId)} className="gap-2">
              <Copy className="h-4 w-4" />
              Copy
            </Button>
          </div>
        </Card>
      )}


      <Card className="p-6 mb-6 border-border/50 bg-card/50 backdrop-blur">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold">Session Management</h2>
            <Badge variant="secondary">{sessions.length} Total</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadSessions} disabled={loadingSessions}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loadingSessions ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSessionsExpanded(!sessionsExpanded)} className="gap-2">
              {sessionsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {sessionsExpanded ? "Hide" : "Show"} Sessions
            </Button>
          </div>
        </div>


        {sessionsExpanded && (
          <div className="mt-4">
            {loadingSessions ? (
              <div className="text-center py-8 text-muted-foreground">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No sessions found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session ID</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead>Cities</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((session) => {
                    const status = getSessionStatus(session)
                    const isCurrentSession = session.sessionId === sessionId
                    return (
                      <TableRow key={session.sessionId} className={isCurrentSession ? "bg-primary/5" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm">{session.sessionId.slice(0, 8)}...</span>
                            {isCurrentSession && (
                              <Badge variant="default" className="text-xs">
                                Current
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}</TableCell>
                        <TableCell>
                          {session.expiresAt ? (
                            formatDistanceToNow(new Date(session.expiresAt * 1000), { addSuffix: true })
                          ) : (
                            <span className="text-muted-foreground">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={status === "active" ? "default" : "secondary"}>{status}</Badge>
                        </TableCell>
                        <TableCell>{session.data?.region || "-"}</TableCell>
                        <TableCell>{session.data?.cities?.length || 0}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copySessionId(session.sessionId)}
                              title="Copy Session ID"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSessionToDelete(session.sessionId)
                                setDeleteDialogOpen(true)
                              }}
                              title="Delete Session"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </Card>


      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <CloudRain className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-bold">Rainfall Data Controller</h1>
        </div>
        <p className="text-muted-foreground">Upload and manage rainfall monitoring data for all displays</p>
      </div>


      {status && (
        <Card
          className="mb-6 p-4 border-l-4"
          style={{
            borderLeftColor: status.type === "success" ? "hsl(var(--chart-2))" : "hsl(var(--destructive))",
          }}
        >
          <div className="flex items-center gap-3">
            {status.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-chart-2" />
            ) : (
              <AlertCircle className="h-5 w-5 text-destructive" />
            )}
            <p className="font-medium">{status.message}</p>
          </div>
        </Card>
      )}


      <form onSubmit={handleSubmit}>
        <Card className="p-6 mb-6 border-border/50 bg-card/50 backdrop-blur">
          <h2 className="text-xl font-semibold mb-4">Primary Rainfall Data</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CloudRain className="h-5 w-5 text-chart-1" />
                <Label htmlFor="rainfall" className="font-semibold">
                  Rainfall (mm)
                </Label>
              </div>
              <Input
                id="rainfall"
                type="number"
                min="0"
                step="0.1"
                value={data.rainfall}
                onChange={(e) => handleRainfallChange(Number.parseFloat(e.target.value) || 0)}
                className="text-lg h-12"
                required
              />
            </div>


            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-5 w-5 text-chart-2" />
                <Label htmlFor="duration" className="font-semibold">
                  Duration (hours)
                </Label>
              </div>
              <Input
                id="duration"
                type="number"
                min="0"
                step="0.1"
                value={data.duration}
                onChange={(e) => handleDurationChange(Number.parseFloat(e.target.value) || 0)}
                className="text-lg h-12"
                required
              />
            </div>


            <div>
              <div className="flex items-center gap-2 mb-2">
                <Droplets className="h-5 w-5 text-chart-3" />
                <Label className="font-semibold">Intensity (mm/hr)</Label>
              </div>
              <div className="h-12 px-4 rounded-lg bg-muted border border-border flex items-center">
                <span className="text-lg font-mono font-semibold">{data.intensity.toFixed(2)}</span>
              </div>
            </div>


            <div>
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="h-5 w-5 text-chart-4" />
                <Label htmlFor="region" className="font-semibold">
                  Region
                </Label>
              </div>
              <Input
                id="region"
                type="text"
                value={data.region}
                onChange={(e) => handleInputChange("region", e.target.value)}
                className="text-lg h-12"
                placeholder="e.g., Northern District"
                required
              />
            </div>
          </div>
        </Card>


        <Card className="p-6 mb-6 border-border/50 bg-card/50 backdrop-blur">
          <h2 className="text-xl font-semibold mb-4">Weather Conditions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Wind className="h-5 w-5 text-chart-1" />
                <Label htmlFor="windSpeed" className="font-semibold">
                  Wind Speed (km/h)
                </Label>
              </div>
              <Input
                id="windSpeed"
                type="number"
                min="0"
                step="0.1"
                value={data.windSpeed}
                onChange={(e) => handleInputChange("windSpeed", Number.parseFloat(e.target.value) || 0)}
                className="text-lg h-12"
              />
            </div>


            <div>
              <div className="flex items-center gap-2 mb-2">
                <Droplets className="h-5 w-5 text-chart-2" />
                <Label htmlFor="humidity" className="font-semibold">
                  Humidity (%)
                </Label>
              </div>
              <Input
                id="humidity"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={data.humidity}
                onChange={(e) => handleInputChange("humidity", Number.parseFloat(e.target.value) || 0)}
                className="text-lg h-12"
              />
            </div>


            <div>
              <div className="flex items-center gap-2 mb-2">
                <Thermometer className="h-5 w-5 text-chart-3" />
                <Label htmlFor="temperature" className="font-semibold">
                  Temperature (°C)
                </Label>
              </div>
              <Input
                id="temperature"
                type="number"
                step="0.1"
                value={data.temperature}
                onChange={(e) => handleInputChange("temperature", Number.parseFloat(e.target.value) || 0)}
                className="text-lg h-12"
              />
            </div>
          </div>
        </Card>


        <Card className="p-6 mb-6 border-border/50 bg-card/50 backdrop-blur">
          <h2 className="text-xl font-semibold mb-4">Affected Cities</h2>


          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <Label htmlFor="cityName" className="text-sm">
                City Name
              </Label>
              <Input
                id="cityName"
                type="text"
                value={newCity.name}
                onChange={(e) => setNewCity((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Mumbai"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="cityRainfall" className="text-sm">
                Rainfall (mm)
              </Label>
              <Input
                id="cityRainfall"
                type="number"
                min="0"
                step="0.1"
                value={newCity.rainfall}
                onChange={(e) => setNewCity((prev) => ({ ...prev, rainfall: Number.parseFloat(e.target.value) || 0 }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="cityPopulation" className="text-sm">
                Population
              </Label>
              <Input
                id="cityPopulation"
                type="number"
                min="0"
                value={newCity.population}
                onChange={(e) => setNewCity((prev) => ({ ...prev, population: Number.parseInt(e.target.value) || 0 }))}
                placeholder="e.g., 1000000"
                className="mt-1"
              />
            </div>
            <div className="flex items-end">
              <Button type="button" onClick={addCity} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Add City
              </Button>
            </div>
          </div>


          {data.cities.length > 0 ? (
            <div className="space-y-2">
              {data.cities.map((city, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-background rounded-lg border border-border"
                >
                  <div className="flex-1 grid grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">City</p>
                      <p className="font-semibold">{city.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Rainfall</p>
                      <p className="font-mono">{city.rainfall} mm</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Population</p>
                      <p className="font-mono">{city.population.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <p className="font-semibold capitalize">{city.status}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeCity(index)}
                    className="ml-4 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No cities added yet. Add cities to track affected areas.
            </p>
          )}
        </Card>


        <Card className="p-6 border-border/50 bg-card/50 backdrop-blur">
          <Button type="submit" size="lg" className="w-full text-lg h-14" disabled={loading}>
            {loading ? "Updating..." : "Update Rainfall Data - Broadcast to All Displays"}
          </Button>
        </Card>
      </form>


      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Session</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this session? This action cannot be undone and all viewers will lose
              access to this session's data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteSession}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}





