import type { LatLng } from "../../../api/Api"

export function distanceFromMap(node: LatLng, min: LatLng, max: LatLng): { eastKm: number; northKm: number } {
  const nearestLat = Math.max(Math.min(node.lat, max.lat), min.lat)
  const nearestLng = Math.max(Math.min(node.lng, max.lng), min.lng)

  const latDiff = node.lat - nearestLat
  const lngDiff = node.lng - nearestLng

  const kmPerDegree = 111

  const northKm = latDiff * kmPerDegree
  const eastKm = lngDiff * kmPerDegree * Math.cos((node.lat * Math.PI) / 180)

  return { eastKm: eastKm, northKm: northKm }
}
