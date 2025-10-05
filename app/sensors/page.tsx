"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, AlertTriangle, CheckCircle, XCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { SensorCard } from "@/components/sensor-card"
import { SensorDetailModal } from "@/components/sensor-detail-modal"

export interface Sensor {
  id: string
  name: string
  type: "temperature" | "pressure" | "humidity" | "flow" | "level" | "vibration"
  value: number
  unit: string
  status: "normal" | "warning" | "critical"
  location: string
  lastUpdate: Date
  min: number
  max: number
  threshold: {
    warning: number
    critical: number
  }
  history: Array<{ timestamp: Date; value: number }>
}

// Mock sensor data generator
function generateSensorData(): Sensor[] {
  const now = new Date()

  return [
    {
      id: "TEMP-001",
      name: "Reactor Temperature",
      type: "temperature",
      value: 78.5,
      unit: "°C",
      status: "normal",
      location: "Reactor Chamber A",
      lastUpdate: now,
      min: 20,
      max: 100,
      threshold: { warning: 85, critical: 95 },
      history: generateHistory(75, 5, 20),
    },
    {
      id: "PRES-002",
      name: "Main Line Pressure",
      type: "pressure",
      value: 142.3,
      unit: "PSI",
      status: "normal",
      location: "Pipeline Section 3",
      lastUpdate: now,
      min: 0,
      max: 200,
      threshold: { warning: 180, critical: 195 },
      history: generateHistory(140, 10, 20),
    },
    {
      id: "HUM-003",
      name: "Storage Humidity",
      type: "humidity",
      value: 68.2,
      unit: "%",
      status: "warning",
      location: "Storage Unit B",
      lastUpdate: now,
      min: 0,
      max: 100,
      threshold: { warning: 65, critical: 80 },
      history: generateHistory(60, 8, 20),
    },
    {
      id: "FLOW-004",
      name: "Coolant Flow Rate",
      type: "flow",
      value: 245.8,
      unit: "L/min",
      status: "normal",
      location: "Cooling System",
      lastUpdate: now,
      min: 0,
      max: 500,
      threshold: { warning: 100, critical: 50 },
      history: generateHistory(250, 20, 20),
    },
    {
      id: "LEVEL-005",
      name: "Tank Level",
      type: "level",
      value: 87.5,
      unit: "%",
      status: "normal",
      location: "Storage Tank 1",
      lastUpdate: now,
      min: 0,
      max: 100,
      threshold: { warning: 90, critical: 95 },
      history: generateHistory(85, 5, 20),
    },
    {
      id: "VIB-006",
      name: "Pump Vibration",
      type: "vibration",
      value: 12.8,
      unit: "mm/s",
      status: "critical",
      location: "Pump Station 2",
      lastUpdate: now,
      min: 0,
      max: 20,
      threshold: { warning: 10, critical: 15 },
      history: generateHistory(8, 4, 20),
    },
    {
      id: "TEMP-007",
      name: "Ambient Temperature",
      type: "temperature",
      value: 24.3,
      unit: "°C",
      status: "normal",
      location: "Control Room",
      lastUpdate: now,
      min: 0,
      max: 50,
      threshold: { warning: 30, critical: 35 },
      history: generateHistory(23, 2, 20),
    },
    {
      id: "PRES-008",
      name: "Hydraulic Pressure",
      type: "pressure",
      value: 195.7,
      unit: "PSI",
      status: "warning",
      location: "Hydraulic System",
      lastUpdate: now,
      min: 0,
      max: 250,
      threshold: { warning: 190, critical: 220 },
      history: generateHistory(180, 15, 20),
    },
  ]
}

// Generate historical data points
function generateHistory(baseValue: number, variance: number, points: number) {
  const history = []
  const now = Date.now()

  for (let i = points - 1; i >= 0; i--) {
    history.push({
      timestamp: new Date(now - i * 5000), // 5 seconds apart
      value: baseValue + (Math.random() - 0.5) * variance * 2,
    })
  }

  return history
}

// Update sensor values with realistic variations
function updateSensorValues(sensors: Sensor[]): Sensor[] {
  return sensors.map((sensor) => {
    // Generate new value with small random variation
    const variation = (Math.random() - 0.5) * 2
    let newValue = sensor.value + variation

    // Keep within reasonable bounds
    newValue = Math.max(sensor.min, Math.min(sensor.max, newValue))

    // Determine status based on thresholds
    let status: "normal" | "warning" | "critical" = "normal"
    if (sensor.type === "flow" && newValue < sensor.threshold.critical) {
      status = "critical"
    } else if (sensor.type === "flow" && newValue < sensor.threshold.warning) {
      status = "warning"
    } else if (sensor.type !== "flow" && newValue >= sensor.threshold.critical) {
      status = "critical"
    } else if (sensor.type !== "flow" && newValue >= sensor.threshold.warning) {
      status = "warning"
    }

    // Update history
    const newHistory = [...sensor.history.slice(1), { timestamp: new Date(), value: newValue }]

    return {
      ...sensor,
      value: newValue,
      status,
      lastUpdate: new Date(),
      history: newHistory,
    }
  })
}

export default function SensorsPage() {
  const [sensors, setSensors] = useState<Sensor[]>([])
  const [selectedSensor, setSelectedSensor] = useState<Sensor | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize sensors
  useEffect(() => {
    setSensors(generateSensorData())
    setIsLoading(false)
  }, [])

  // Auto-refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setSensors((prev) => updateSensorValues(prev))
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const statusCounts = {
    normal: sensors.filter((s) => s.status === "normal").length,
    warning: sensors.filter((s) => s.status === "warning").length,
    critical: sensors.filter((s) => s.status === "critical").length,
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Activity className="h-12 w-12 animate-pulse text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading sensors...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/">
              <Button variant="outline" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-4xl font-bold text-balance">Real-Time Sensor Monitoring</h1>
              <p className="text-muted-foreground mt-1">
                Live data from {sensors.length} sensors • Updates every 5 seconds
              </p>
            </div>
          </div>

          {/* Status Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 border-chart-2/50 bg-chart-2/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Normal</p>
                  <p className="text-3xl font-bold text-chart-2">{statusCounts.normal}</p>
                </div>
                <CheckCircle className="h-10 w-10 text-chart-2" />
              </div>
            </Card>

            <Card className="p-4 border-chart-3/50 bg-chart-3/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Warning</p>
                  <p className="text-3xl font-bold text-chart-3">{statusCounts.warning}</p>
                </div>
                <AlertTriangle className="h-10 w-10 text-chart-3" />
              </div>
            </Card>

            <Card className="p-4 border-destructive/50 bg-destructive/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Critical</p>
                  <p className="text-3xl font-bold text-destructive">{statusCounts.critical}</p>
                </div>
                <XCircle className="h-10 w-10 text-destructive" />
              </div>
            </Card>
          </div>
        </div>

        {/* Sensor Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sensors.map((sensor) => (
            <SensorCard key={sensor.id} sensor={sensor} onClick={() => setSelectedSensor(sensor)} />
          ))}
        </div>
      </div>

      {/* Sensor Detail Modal */}
      {selectedSensor && <SensorDetailModal sensor={selectedSensor} onClose={() => setSelectedSensor(null)} />}
    </div>
  )
}
