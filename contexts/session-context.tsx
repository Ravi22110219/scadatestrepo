"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

interface SessionContextType {
  sessionId: string
  broadcastUpdate: () => void
  lastUpdate: number
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessionId] = useState(() => `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`)
  const [lastUpdate, setLastUpdate] = useState(0)

  useEffect(() => {
    // Listen for updates from other tabs/windows
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "scada-update-trigger" && e.newValue) {
        setLastUpdate(Number.parseInt(e.newValue))
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [])

  const broadcastUpdate = () => {
    const timestamp = Date.now()
    localStorage.setItem("scada-update-trigger", timestamp.toString())
    setLastUpdate(timestamp)
  }

  return (
    <SessionContext.Provider value={{ sessionId, broadcastUpdate, lastUpdate }}>{children}</SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider")
  }
  return context
}
