"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { X, Clock, MapPin, AlertTriangle } from "lucide-react"
import type { Sensor } from "@/app/sensors/page"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface SensorDetailModalProps {
  sensor: Sensor
  onClose: () => void
}

const statusColors = {
  normal: "bg-chart-2 text-background",
  warning: "bg-chart-3 text-background",
  critical: "bg-destructive text-background",
}

export function SensorDetailModal({ sensor, onClose }: SensorDetailModalProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "unset"
    }
  }, [])

  if (!mounted) return null

  // Format history data for chart
  const chartData = sensor.history.map((point) => ({
    time: point.timestamp.toLocaleTimeString(),
    value: Number(point.value.toFixed(2)),
  }))

  const chartConfig = {
    value: {
      label: `${sensor.name} (${sensor.unit})`,
      color: "hsl(var(--color-chart-1))",
    },
  }

  return (
    <div
      className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-2 text-balance">{sensor.name}</h2>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {sensor.location}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {sensor.lastUpdate.toLocaleTimeString()}
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Current Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="p-4 bg-card/50">
              <p className="text-sm text-muted-foreground mb-1">Current Value</p>
              <p className="text-3xl font-bold">
                {sensor.value.toFixed(2)} <span className="text-lg text-muted-foreground">{sensor.unit}</span>
              </p>
            </Card>

            <Card className="p-4 bg-card/50">
              <p className="text-sm text-muted-foreground mb-1">Status</p>
              <Badge className={`${statusColors[sensor.status]} text-lg px-3 py-1`}>
                {sensor.status.toUpperCase()}
              </Badge>
            </Card>

            <Card className="p-4 bg-card/50">
              <p className="text-sm text-muted-foreground mb-1">Sensor ID</p>
              <p className="text-xl font-mono font-semibold">{sensor.id}</p>
            </Card>
          </div>

          {/* Thresholds */}
          <Card className="p-4 mb-6 bg-card/50">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Threshold Configuration
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground mb-1">Minimum</p>
                <p className="font-semibold">
                  {sensor.min} {sensor.unit}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Warning</p>
                <p className="font-semibold text-chart-3">
                  {sensor.threshold.warning} {sensor.unit}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Critical</p>
                <p className="font-semibold text-destructive">
                  {sensor.threshold.critical} {sensor.unit}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Maximum</p>
                <p className="font-semibold">
                  {sensor.max} {sensor.unit}
                </p>
              </div>
            </div>
          </Card>

          {/* Historical Chart */}
          <Card className="p-4 bg-card/50">
            <h3 className="font-semibold mb-4">Historical Data (Last 100 seconds)</h3>
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="time" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis
                    className="text-xs"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                    domain={[sensor.min, sensor.max]}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--color-chart-1))"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </Card>
        </div>
      </Card>
    </div>
  )
}
