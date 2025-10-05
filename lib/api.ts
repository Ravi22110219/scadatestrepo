/**
 * API client for SCADA monitoring system with session management
 * Handles communication with AWS Lambda backend via API Gateway
 */


const API_URL = process.env.NEXT_PUBLIC_API_URL


if (!API_URL) {
  console.error("NEXT_PUBLIC_API_URL is not defined in environment variables")
}


interface City {
  name: string
  rainfall: number // mm
  population: number
  status: "safe" | "warning" | "danger" | "critical"
}


interface ScadaData {
  rainfall: number // mm
  duration: number // hours
  intensity: number // mm/hr
  region: string
  cities: City[]
  windSpeed: number // km/h
  humidity: number // %
  temperature: number // °C
}


interface SessionResponse {
  sessionId: string
  message: string
  timestamp: string
  expiresAt?: string
  expiryHours?: number
}


interface JoinSessionResponse {
  sessionId: string
  data: ScadaData
  timestamp: number
  createdAt: string
  exists: boolean
}


interface SessionDataResponse {
  sessionId: string
  data: ScadaData
  timestamp: number
}


interface UpdateResponse {
  message: string
  sessionId: string
  data: ScadaData
  timestamp: number
}


interface SessionListItem {
  sessionId: string
  data: ScadaData
  timestamp: number
  createdAt: string
  expiresAt?: number
}


interface ListSessionsResponse {
  sessions: SessionListItem[]
  count: number
}


/**
 * Start a new SCADA session with optional expiry time
 * POST /session/start
 * @param expiryHours - Optional number of hours until session expires
 * @returns Promise with new sessionId
 */
export async function startSession(expiryHours?: number): Promise<SessionResponse> {
  if (!API_URL) {
    throw new Error(
      "API URL is not configured. Please add NEXT_PUBLIC_API_URL to your environment variables in Project Settings (⚙️ icon → Environment Variables)",
    )
  }


  try {
    console.log("[v0] Starting new session...", expiryHours ? `with ${expiryHours}h expiry` : "")
    const response = await fetch(`${API_URL}/session/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: expiryHours ? JSON.stringify({ expiryHours }) : undefined,
    })


    console.log("[v0] Start session response status:", response.status)


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Start session error:", errorData)
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result: SessionResponse = await response.json()
    console.log("[v0] Session started successfully:", result.sessionId)
    return result
  } catch (error) {
    console.error("[v0] Error starting session:", error)
    throw error
  }
}


/**
 * Join an existing SCADA session
 * GET /session/:id
 * @param sessionId - The session ID to join
 * @returns Promise with session data
 */
export async function joinSession(sessionId: string): Promise<JoinSessionResponse> {
  if (!API_URL) {
    throw new Error(
      "API URL is not configured. Please add NEXT_PUBLIC_API_URL to your environment variables in Project Settings (⚙️ icon → Environment Variables)",
    )
  }


  if (!sessionId) {
    throw new Error("Session ID is required")
  }


  try {
    console.log("[v0] Joining session:", sessionId)
    const response = await fetch(`${API_URL}/session/${sessionId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })


    console.log("[v0] Join session response status:", response.status)


    if (response.status === 404) {
      console.error("[v0] Session not found:", sessionId)
      return {
        sessionId,
        data: {} as ScadaData,
        timestamp: 0,
        createdAt: "",
        exists: false,
      }
    }


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Join session error:", errorData)
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result: JoinSessionResponse = await response.json()
    console.log("[v0] Session joined successfully:", result.sessionId)
    return result
  } catch (error) {
    console.error("[v0] Error joining session:", error)
    throw error
  }
}


/**
 * Update session data in DynamoDB
 * PUT /session/:id
 * @param sessionId - The session ID to update
 * @param data - SCADA parameters to update
 * @returns Promise with update confirmation
 */
export async function updateSessionData(sessionId: string, data: ScadaData): Promise<UpdateResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured. Please set NEXT_PUBLIC_API_URL in .env.local")
  }


  if (!sessionId) {
    throw new Error("Session ID is required")
  }


  try {
    const response = await fetch(`${API_URL}/session/${sessionId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    })


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result: UpdateResponse = await response.json()
    return result
  } catch (error) {
    console.error("Error updating session data:", error)
    throw error
  }
}


/**
 * Get session data from DynamoDB (for polling)
 * GET /session/:id/data
 * @param sessionId - The session ID to fetch data for
 * @returns Promise with current session data
 */
export async function getSessionData(sessionId: string): Promise<SessionDataResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured. Please set NEXT_PUBLIC_API_URL in .env.local")
  }


  if (!sessionId) {
    throw new Error("Session ID is required")
  }


  try {
    const response = await fetch(`${API_URL}/session/${sessionId}/data`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      // Disable caching to ensure fresh data on every poll
      cache: "no-store",
    })


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result: SessionDataResponse = await response.json()
    return result
  } catch (error) {
    console.error("Error fetching session data:", error)
    throw error
  }
}


/**
 * List all active sessions
 * GET /sessions
 * @returns Promise with list of all sessions
 */
export async function listSessions(): Promise<ListSessionsResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured. Please set NEXT_PUBLIC_API_URL in environment variables")
  }


  try {
    const response = await fetch(`${API_URL}/session`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result: ListSessionsResponse = await response.json()
    return result
  } catch (error) {
    console.error("Error listing sessions:", error)
    throw error
  }
}


/**
 * Delete a session
 * DELETE /session/:id
 * @param sessionId - The session ID to delete
 * @returns Promise with deletion confirmation
 */
export async function deleteSession(sessionId: string): Promise<{ message: string; sessionId: string }> {
  if (!API_URL) {
    throw new Error("API URL is not configured. Please set NEXT_PUBLIC_API_URL in environment variables")
  }


  if (!sessionId) {
    throw new Error("Session ID is required")
  }


  try {
    const response = await fetch(`${API_URL}/session/${sessionId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    })


    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`)
    }


    const result = await response.json()
    return result
  } catch (error) {
    console.error("Error deleting session:", error)
    throw error
  }
}


export async function updateScadaData(data: ScadaData): Promise<UpdateResponse> {
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("sessionId") : null
  if (!sessionId) {
    throw new Error("No active session. Please start or join a session first.")
  }
  return updateSessionData(sessionId, data)
}


export async function getScadaData(): Promise<SessionDataResponse> {
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("sessionId") : null
  if (!sessionId) {
    throw new Error("No active session. Please start or join a session first.")
  }
  return getSessionData(sessionId)
}


export type {
  ScadaData,
  City,
  SessionResponse,
  JoinSessionResponse,
  SessionDataResponse,
  UpdateResponse,
  SessionListItem,
  ListSessionsResponse,
}





