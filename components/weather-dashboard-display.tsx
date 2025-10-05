"use client"

import { useState, useEffect } from "react"
import { getScadaData, type ScadaData } from "@/lib/api"
import { useSession } from "@/contexts/session-context"

const POLL_INTERVAL = Number.parseInt(process.env.NEXT_PUBLIC_POLL_INTERVAL || "5000")

export default function WeatherDashboardDisplay() {
  const { lastUpdate } = useSession()

  const [data, setData] = useState<ScadaData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdateTime, setLastUpdateTime] = useState<Date | null>(null)

  const fetchData = async () => {
    try {
      const response = await getScadaData()
      setData(response.data)
      setLastUpdateTime(new Date(response.timestamp))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (lastUpdate > 0) {
      fetchData()
    }
  }, [lastUpdate])
}
