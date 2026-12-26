import { ActionIcon, Group, Modal, Stack, Table, Title } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { IconEdit, IconPlus, IconX } from "@tabler/icons-react"
import { AvailableDomainAssignmentForm } from "./AvailableDomainAssignmentForm"
import { RegionWithTimestampedNodes } from "../../../store/my_regions"
import { useState } from "react"
import { DomainAssignment, DomainAssignmentType, RegisteredDomainProviderDetail } from "../../../api/Api"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"
import DomainAssignmentStatusDisplay from "./DomainAssignmentStatusDisplay"

interface AvailableDomainsListProps {
  userCreatedRegions: RegionWithTimestampedNodes[]
  domainProviderDetail: RegisteredDomainProviderDetail
}

export default function AvailableDomainsList({ userCreatedRegions, domainProviderDetail }: AvailableDomainsListProps) {
  const [opened, { open, close }] = useDisclosure(false)

  const { userCreatedRegionOptions, domainAssignments, onDeleteDomainAssignment, onSubmitDomainAssignment } = useDomainAssignmentContext()
  const [assignmentToEdit, setAssignmentToEdit] = useState<DomainAssignment | undefined>(undefined)
  const onSubmit = (values: DomainAssignment) => {
    onSubmitDomainAssignment(values)
    close()
  }

  const { domain, tld } = domainProviderDetail
  return (
    <>
      <Stack>
        <Group justify="space-between">
          <Title order={3}>Available Domains</Title>
          <ActionIcon
            size="lg"
            onClick={() => {
              setAssignmentToEdit(undefined)
              open()
            }}
          >
            <IconPlus />
          </ActionIcon>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Subdomain</Table.Th>
                <Table.Th>Assigned Region</Table.Th>
                <Table.Th>Assigned Node</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Edit</Table.Th>
                <Table.Th>Delete</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {domainAssignments
                .filter((a) => a.assignment_type === DomainAssignmentType.Available)
                .map((value) => {
                  const fullDomainDisplay = `${value.subdomain}.${domain}.${tld}`
                  const assignedRegionDisplay = userCreatedRegionOptions.find((r) => r.value === value.assigned_region_id)?.label
                  const assignedNodeId = value.assigned_node_id
                  const assignedNodeDisplay =
                    userCreatedRegions.flatMap((r) => r.nodes).find((n) => n.node_id === assignedNodeId)?.name ??
                    `${assignedNodeId?.substring(0, 20)}...`

                  return (
                    <Table.Tr key={value.subdomain}>
                      <Table.Td>{fullDomainDisplay}</Table.Td>
                      <Table.Td>{assignedRegionDisplay}</Table.Td>
                      <Table.Td>{assignedNodeId && assignedNodeDisplay}</Table.Td>
                      <Table.Td>
                        <DomainAssignmentStatusDisplay status={value.status} />
                      </Table.Td>
                      <Table.Td>
                        <IconEdit
                          style={{ cursor: "pointer" }}
                          onClick={() => {
                            setAssignmentToEdit(value)
                            open()
                          }}
                        />
                      </Table.Td>
                      <Table.Td>
                        <IconX style={{ cursor: "pointer", color: "red" }} onClick={() => onDeleteDomainAssignment(value)} />
                      </Table.Td>
                    </Table.Tr>
                  )
                })}
            </Table.Tbody>
          </Table>
        </Group>
      </Stack>
      <Modal opened={opened} onClose={close} title="Add Available Domain" centered>
        <AvailableDomainAssignmentForm onSubmit={onSubmit} existingAssignment={assignmentToEdit} />
      </Modal>
    </>
  )
}
