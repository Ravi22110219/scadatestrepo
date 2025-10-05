import RainfallChartDisplay from "@/components/rainfall-chart-display"
import { ProtectedRoute } from "@/components/protected-route"

export default function Display1Page() {
  return (
    <ProtectedRoute>
      <RainfallChartDisplay />
    </ProtectedRoute>
  )
}