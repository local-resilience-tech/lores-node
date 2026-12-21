import { ActionIcon, Box, Popover, Tooltip } from "@mantine/core"
import { IconMapPinFilled, IconX } from "@tabler/icons-react"
import type { ReactNode } from "react"
import type { RegionNodeDetails } from "../../../api/Api"
import NodeCard from "./NodeCard"

type MapNodeIconProps = {
  node: RegionNodeDetails
  left: string
  top: string
  color: string
  opacity?: number
  isRegionCreator: boolean
  isSelected: boolean
  onToggle: () => void
  onClose: () => void
  children?: ReactNode
}

export default function MapNodeIcon({
  node,
  left,
  top,
  color,
  opacity = 1,
  isRegionCreator,
  isSelected,
  onToggle,
  onClose,
  children,
}: MapNodeIconProps) {
  return (
    <Popover
      opened={isSelected}
      onDismiss={onClose}
      withinPortal={false}
      position="top"
      offset={8}
      withArrow
      shadow="md"
      middlewares={{ flip: true, shift: { padding: 8 } }}
    >
      <Popover.Target>
        <Tooltip label={node.name ?? node.node_id} withArrow color="gray" disabled={isSelected}>
          <Box
            style={{
              position: "absolute",
              left,
              top,
              transform: "translate(-50%, -100%)",
              cursor: "pointer",
              lineHeight: 0,
            }}
            onClick={(event) => {
              event.stopPropagation()
              onToggle()
            }}
          >
            <IconMapPinFilled color={color} size={36} style={{ display: "block", opacity }} />
            {children}
          </Box>
        </Tooltip>
      </Popover.Target>

      <Popover.Dropdown onClick={(event) => event.stopPropagation()} p={0} style={{ width: "min(420px, calc(100vw - 1rem))" }}>
        <NodeCard
          node={node}
          isRegionCreator={isRegionCreator}
          rightSection={
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label="Close node details"
              onClick={(event) => {
                event.stopPropagation()
                onClose()
              }}
            >
              <IconX size={16} />
            </ActionIcon>
          }
        />
      </Popover.Dropdown>
    </Popover>
  )
}
