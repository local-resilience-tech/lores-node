import type { LatLng } from "../../../api/Api"
import { Coordinate2D } from "./coordinate_2D"

export function distanceFromMap(point: LatLng, min: LatLng, max: LatLng): { eastKm: number; northKm: number } {
  const degrees = Coordinate2D.fromLatLng(point).displacementFromBounds(Coordinate2D.fromLatLng(min), Coordinate2D.fromLatLng(max))
  return cartesianDegreesToApproxKm(degrees, point.lat)
}

function cartesianDegreesToApproxKm(degrees: Coordinate2D, latitude: number) {
  const kmPerDegree = 111
  const eastKm = degrees.x * kmPerDegree * Math.cos((latitude * Math.PI) / 180)
  const northKm = degrees.y * kmPerDegree
  return { eastKm, northKm }
}
