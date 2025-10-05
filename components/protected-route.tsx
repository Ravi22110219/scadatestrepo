"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { joinSession } from "@/lib/api"
import { Loader2 } from "lucide-react"

interface ProtectedRouteProps {
  children: React.ReactNode
}

/**
 * Protected route component that validates session before allowing access
 * Redirects to home page if no valid session is found
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter()
  const [isValidating, setIsValidating] = useState(true)
  const [isValid, setIsValid] = useState(false)

  useEffect(() => {
    const validateSession = async () => {
      try {
        const sessionId = localStorage.getItem("sessionId")

        if (!sessionId) {
          console.log("  No session ID found, redirecting to home")
          router.push("/")
          return
        }

        // Validate session exists in database
        const response = await joinSession(sessionId)

        if (!response.sessionId) {
          console.log("  Session does not exist, redirecting to home")
          localStorage.removeItem("sessionId")
          localStorage.removeItem("isController")
          router.push("/")
          return
        }

        console.log("  Session validated successfully")
        setIsValid(true)
      } catch (error) {
        console.error("  Session validation error:", error)
        router.push("/")
      } finally {
        setIsValidating(false)
      }
    }

    validateSession()
  }, [router])

  if (isValidating) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Validating session...</p>
        </div>
      </div>
    )
  }

  if (!isValid) {
    return null
  }

  return <>{children}</>
}