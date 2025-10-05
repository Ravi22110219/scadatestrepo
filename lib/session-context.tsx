"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface SessionContextType {
  sessionId: string | null
  setSessionId: (id: string | null) => void
  isController: boolean
  setIsController: (value: boolean) => void
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionIdState] = useState<string | null>(null)
  const [isController, setIsControllerState] = useState(false)

  // Load session from localStorage on mount
  useEffect(() => {
    const storedSessionId = localStorage.getItem("sessionId")
    const storedIsController = localStorage.getItem("isController") === "true"
    if (storedSessionId) {
      setSessionIdState(storedSessionId)
      setIsControllerState(storedIsController)
    }
  }, [])

  const setSessionId = (id: string | null) => {
    setSessionIdState(id)
    if (id) {
      localStorage.setItem("sessionId", id)
    } else {
      localStorage.removeItem("sessionId")
    }
  }

  const setIsController = (value: boolean) => {
    setIsControllerState(value)
    localStorage.setItem("isController", value.toString())
  }

  return (
    <SessionContext.Provider value={{ sessionId, setSessionId, isController, setIsController }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider")
  }
  return context
}
