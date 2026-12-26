import { Popover, Text } from "@mantine/core"
import { DomainAssignmentStatus } from "../../../api/Api"
import { useDisclosure } from "@mantine/hooks"

interface DomainAssignmentStatusDisplayProps {
  status: DomainAssignmentStatus
}

export default function DomainAssignmentStatusDisplay({ status }: DomainAssignmentStatusDisplayProps) {
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <Popover width={200} position="top" shadow="md" opened={opened}>
      <Popover.Target>
        <Text size="sm" onMouseEnter={open} onMouseLeave={close}>
          {status}
        </Text>
      </Popover.Target>
      <Popover.Dropdown>
        <Text size="xs">{DomainAssignmentStatusDescription(status)}</Text>
      </Popover.Dropdown>
    </Popover>
  )
}

function DomainAssignmentStatusDescription(status: DomainAssignmentStatus) {
  switch (status) {
    case DomainAssignmentStatus.AwaitingNodeId:
      return "The assigned node has not configured a public IP address. Once configured, the domain assignment will be automatically submitted to the provider"
    case DomainAssignmentStatus.Deleted:
      return "This assignment has been marked for deletion. Once all changes on this page are complete, submit them using the button below."
    case DomainAssignmentStatus.Edited:
      return "This assignment has been edited. Once all changes on this page complete, submit them using the button below."
    case DomainAssignmentStatus.Failed:
      return "The domain provider rejected this assignment: {INSERT REASON RESPONSE}"
    case DomainAssignmentStatus.New:
      return "This is a new assignment for submission. Once all changes on this page are complete, submit them using the button below."
    case DomainAssignmentStatus.Ok:
      return "For wildcard domains: This assignment has been persisted and communicated to other region nodes. For subdomains assigned to a node: This assignment has been successfully assigned to the node via the domain provider."
    case DomainAssignmentStatus.Pending:
      return "This assignment has been persisted but has not yet been submitted to the domain provider. It will only be submitted to the provider once assigned to a node and that node has a public IP address."
  }
}
