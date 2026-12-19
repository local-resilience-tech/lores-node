import { ActionIcon, Box, Image, Popover, Stack, Text, Tooltip } from "@mantine/core"
import { IconArrowNarrowRight, IconMapPinFilled, IconX } from "@tabler/icons-react"
import { useState } from "react"
import type { LatLng, RegionMap, RegionNodeDetails } from "../../../api/Api"
import { Coordinate2D } from "../utilities/coordinate_2D"
import { distanceFromMap } from "../utilities/distance"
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
          <Popover
            key={node.node_id}
            opened={selectedNodeId === node.node_id}
            onDismiss={() => setSelectedNodeId(null)}
            withinPortal={false}
            position="top"
            offset={8}
            withArrow
            shadow="md"
            middlewares={{ flip: true, shift: { padding: 8 } }}
          >
            <Popover.Target>
              <Tooltip label={node.name ?? node.node_id} withArrow color="gray" disabled={selectedNodeId === node.node_id}>
                <Box
                  style={{
                    position: "absolute",
                    left: `${position.toScreenPercent().x}%`,
                    top: `${position.toScreenPercent().y}%`,
                    transform: "translate(-50%, -100%)",
                    cursor: "pointer",
                    lineHeight: 0,
                  }}
                  onClick={(event) => {
                    event.stopPropagation()
                    setSelectedNodeId((current) => (current === node.node_id ? null : node.node_id))
                  }}
                >
                  <IconMapPinFilled color="blue" size={36} style={{ display: "block" }} />
                </Box>
              </Tooltip>
            </Popover.Target>

            <Popover.Dropdown onClick={(event) => event.stopPropagation()} p={0} style={{ width: "min(420px, calc(100vw - 1rem))" }}>
              <NodeCard
                node={node}
                isRegionCreator={regionCreatorId === node.node_id}
                rightSection={
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label="Close node details"
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelectedNodeId(null)
                    }}
                  >
                    <IconX size={16} />
                  </ActionIcon>
                }
              />
            </Popover.Dropdown>
          </Popover>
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
            <Box
              key={node.node_id}
              style={{
                position: "absolute",
                left: `calc(${edgePosition.x}% + ${offsetX}px)`,
                top: `calc(${edgePosition.y}% + ${offsetY}px)`,
                transform: "translate(-50%, -100%)",
                lineHeight: 0,
              }}
            >
              <IconMapPinFilled color="orange" size={36} style={{ display: "block", opacity: 0.6 }} />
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
            </Box>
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
