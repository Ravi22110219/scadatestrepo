"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Thermometer, Gauge, Droplets, Wind, Activity, TrendingUp, TrendingDown, Minus } from "lucide-react"
import type { Sensor } from "@/app/sensors/page"

interface SensorCardProps {
  sensor: Sensor
  onClick: () => void
}

const iconMap = {
  temperature: Thermometer,
  pressure: Gauge,
  humidity: Droplets,
  flow: Wind,
  level: Activity,
  vibration: Activity,
}

const statusColors = {
  normal: "bg-chart-2/20 text-chart-2 border-chart-2/50",
  warning: "bg-chart-3/20 text-chart-3 border-chart-3/50",
  critical: "bg-destructive/20 text-destructive border-destructive/50",
}

const statusBadgeColors = {
  normal: "bg-chart-2 text-background",
  warning: "bg-chart-3 text-background",
  critical: "bg-destructive text-background",
}

export function SensorCard({ sensor, onClick }: SensorCardProps) {
  const Icon = iconMap[sensor.type]

  // Calculate trend from last 3 readings
  const recentHistory = sensor.history.slice(-3)
  const trend = recentHistory.length >= 2 ? recentHistory[recentHistory.length - 1].value - recentHistory[0].value : 0

  const TrendIcon = trend > 0.5 ? TrendingUp : trend < -0.5 ? TrendingDown : Minus

  return (
    <Card
      className={`p-4 cursor-pointer transition-all hover:scale-105 hover:shadow-lg border-2 ${statusColors[sensor.status]}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-background/50">
          <Icon className="h-5 w-5" />
        </div>
        <Badge className={statusBadgeColors[sensor.status]} variant="secondary">
          {sensor.status.toUpperCase()}
        </Badge>
      </div>

      <div className="mb-2">
        <h3 className="font-semibold text-sm mb-1 text-balance">{sensor.name}</h3>
        <p className="text-xs text-muted-foreground">{sensor.location}</p>
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-3xl font-bold">{sensor.value.toFixed(1)}</span>
        <span className="text-sm text-muted-foreground">{sensor.unit}</span>
        <TrendIcon className="h-4 w-4 ml-auto text-muted-foreground" />
      </div>

      <div className="text-xs text-muted-foreground">ID: {sensor.id}</div>
    </Card>
  )
}
