import { Box, Image, Stack, Text } from "@mantine/core"
import { IconArrowNarrowRight } from "@tabler/icons-react"
import { useState } from "react"
import type { LatLng, RegionMap, RegionNodeDetails } from "../../../api/Api"
import { Coordinate2D } from "../utilities/coordinate_2D"
import { distanceFromMap } from "../utilities/distance"
import MapNodeIcon from "./MapNodeIcon"
import NodeCard from "./NodeCard"

const OFF_MAP_PIN_OFFSET_PX = 32

type NodesMapProps = {
  map: RegionMap
  nodes: RegionNodeDetails[]
  regionCreatorId?: string | null
}

export default function NodesMap({ map, nodes, regionCreatorId }: NodesMapProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  if (!map.map_data_url) {
    return <Text c="dimmed">No map image available.</Text>
  }

  const nodesWithPosition = nodes.flatMap((node) => {
    if (!node.latlng) return []
    const position = interpolatePosition(map.min_latlng, map.max_latlng, node.latlng)
    return [{ node, position }]
  })

  const nodesWithoutCoords = nodes.filter((node) => !node.latlng)

  const onMapNodes = nodesWithPosition.filter((item) => item.position.isWithinUnitRange())

  const offMapNodes = nodesWithPosition.filter((item) => !item.position.isWithinUnitRange())

  const hasOffMapNodes = offMapNodes.length > 0

  const toggleSelected = (nodeId: string) => setSelectedNodeId((current) => (current === nodeId ? null : nodeId))

  return (
    <Box p={hasOffMapNodes ? "4rem" : 0}>
      <Box
        style={{
          position: "relative",
          display: "inline-block",
          width: "100%",
          overflow: hasOffMapNodes ? "visible" : "hidden",
        }}
        onClick={() => setSelectedNodeId(null)}
      >
        <Image src={map.map_data_url} alt="Region map" w="100%" h="auto" radius={0} />
        {onMapNodes.map(({ node, position }) => (
          <MapNodeIcon
            key={node.node_id}
            node={node}
            left={`${position.toScreenPercent().x}%`}
            top={`${position.toScreenPercent().y}%`}
            color="blue"
            isRegionCreator={regionCreatorId === node.node_id}
            isSelected={selectedNodeId === node.node_id}
            onToggle={() => toggleSelected(node.node_id)}
            onClose={() => setSelectedNodeId(null)}
          />
        ))}
        {offMapNodes.map(({ node, position }) => {
          const clamped = position.clampToUnitRange()
          const edgePosition = clamped.toScreenPercent()
          const offsetX = Math.sign(position.x - clamped.x) * OFF_MAP_PIN_OFFSET_PX
          const offsetY = Math.sign(position.y - clamped.y) * OFF_MAP_PIN_OFFSET_PX
          if (!node.latlng) return null
          const { eastKm, northKm } = distanceFromMap(node.latlng, map.min_latlng, map.max_latlng)
          const distanceKm = Math.hypot(eastKm, northKm)
          const distanceLabel = distanceKm < 1 ? "<1 km" : `~${Math.round(distanceKm)} km`
          const angleDeg = (-Math.atan2(northKm, eastKm) * 180) / Math.PI
          return (
            <MapNodeIcon
              key={node.node_id}
              node={node}
              left={`calc(${edgePosition.x}% + ${offsetX}px)`}
              top={`calc(${edgePosition.y}% + ${offsetY}px)`}
              color="orange"
              opacity={0.6}
              isRegionCreator={regionCreatorId === node.node_id}
              isSelected={selectedNodeId === node.node_id}
              onToggle={() => toggleSelected(node.node_id)}
              onClose={() => setSelectedNodeId(null)}
            >
              <Box
                style={{
                  position: "absolute",
                  top: "100%",
                  left: "50%",
                  transform: "translateX(-50%)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <IconArrowNarrowRight color="orange" size={16} style={{ transform: `rotate(${angleDeg}deg)` }} />
                <Text size="xs" c="orange" style={{ whiteSpace: "nowrap", lineHeight: 1.2 }}>
                  {distanceLabel}
                </Text>
              </Box>
            </MapNodeIcon>
          )
        })}
      </Box>
      {nodesWithoutCoords.length > 0 && (
        <Stack mt={hasOffMapNodes ? "4rem" : "md"}>
          <Text fw={500}>Nodes without a location</Text>
          {nodesWithoutCoords.map((node) => (
            <NodeCard key={node.node_id} node={node} isRegionCreator={regionCreatorId === node.node_id} />
          ))}
        </Stack>
      )}
    </Box>
  )
}

function interpolatePosition(min: LatLng, max: LatLng, source: LatLng): Coordinate2D {
  const minCoordinate = Coordinate2D.fromLatLng(min)
  const maxCoordinate = Coordinate2D.fromLatLng(max)

  return Coordinate2D.fromLatLng(source).normalizeBetween(minCoordinate, maxCoordinate).invertYWithinUnitRange()
}
