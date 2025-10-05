"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Trash2, RefreshCw, Plus, Clock, AlertCircle, CheckCircle2 } from "lucide-react"
import { listSessions, deleteSession, startSession, type SessionListItem } from "@/lib/api"
import { formatDistanceToNow } from "date-fns"

export default function SessionsPage() {
  const router = useRouter()
  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null)
  const [expiryHours, setExpiryHours] = useState<string>("24")

  const loadSessions = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await listSessions()
      setSessions(response.sessions)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sessions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSessions()
  }, [])

  const handleCreateSession = async () => {
    try {
      const hours = expiryHours ? Number.parseInt(expiryHours) : undefined
      const response = await startSession(hours)
      localStorage.setItem("sessionId", response.sessionId)
      localStorage.setItem("isController", "true")
      router.push("/controller")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create session")
    }
  }

  const handleDeleteSession = async () => {
    if (!sessionToDelete) return

    try {
      await deleteSession(sessionToDelete)
      setSessions(sessions.filter((s) => s.sessionId !== sessionToDelete))
      setDeleteDialogOpen(false)
      setSessionToDelete(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete session")
    }
  }

  const getSessionStatus = (session: SessionListItem) => {
    if (!session.expiresAt) return "active"
    const now = Math.floor(Date.now() / 1000)
    if (session.expiresAt < now) return "expired"
    return "active"
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-4xl font-bold mb-2">Session Management</h1>
        <p className="text-muted-foreground">Manage all SCADA monitoring sessions</p>
      </div>

      {error && (
        <Card className="mb-6 p-4 border-l-4 border-destructive bg-destructive/10">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <p className="font-medium text-destructive">{error}</p>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Plus className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-bold">Create New Session</h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label htmlFor="expiryHours">Expiry Time (hours)</Label>
              <Input
                id="expiryHours"
                type="number"
                min="1"
                max="168"
                value={expiryHours}
                onChange={(e) => setExpiryHours(e.target.value)}
                placeholder="24"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Session will auto-delete after this time (leave empty for no expiry)
              </p>
            </div>
            <Button onClick={handleCreateSession} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Create Session
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle2 className="h-6 w-6 text-chart-2" />
            <h2 className="text-xl font-bold">Active Sessions</h2>
          </div>
          <div className="text-4xl font-bold text-chart-2">
            {sessions.filter((s) => getSessionStatus(s) === "active").length}
          </div>
          <p className="text-sm text-muted-foreground mt-2">Currently running</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="h-6 w-6 text-yellow-500" />
            <h2 className="text-xl font-bold">Total Sessions</h2>
          </div>
          <div className="text-4xl font-bold">{sessions.length}</div>
          <p className="text-sm text-muted-foreground mt-2">All time</p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">All Sessions</h2>
          <Button variant="outline" size="sm" onClick={loadSessions} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {loading ? (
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
                return (
                  <TableRow key={session.sessionId}>
                    <TableCell className="font-mono text-sm">{session.sessionId.slice(0, 8)}...</TableCell>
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
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSessionToDelete(session.sessionId)
                          setDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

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