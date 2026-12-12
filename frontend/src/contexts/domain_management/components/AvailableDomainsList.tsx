import { ActionIcon, Group, Modal, Stack, Table, Title } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { IconEdit, IconPlus } from "@tabler/icons-react"
import { AvailableDomainAssignmentForm, AvailableDomainAssignmentFormValues } from "./AvailableDomainAssignmentForm"
import { RegionWithTimestampedNodes } from "../../../store/my_regions"
import { useState } from "react"
import { RegisteredDomainProviderDetail } from "../../../api/Api"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"

interface AvailableDomainsListProps {
  userCreatedRegions: RegionWithTimestampedNodes[]
  domainProviderDetail: RegisteredDomainProviderDetail
}

export default function AvailableDomainsList({ userCreatedRegions, domainProviderDetail }: AvailableDomainsListProps) {
  const [opened, { open, close }] = useDisclosure(false)

  const { userCreatedRegionOptions, availableDomainAssignments, onSubmitAvailableDomain } = useDomainAssignmentContext()
  const [assignmentToEdit, setAssignmentToEdit] = useState<{ value: AvailableDomainAssignmentFormValues; index: number } | undefined>(
    undefined,
  )
  const onSubmit = (values: AvailableDomainAssignmentFormValues) => {
    onSubmitAvailableDomain(values, assignmentToEdit?.index)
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
              {availableDomainAssignments.map((value, index) => {
                const fullDomainDisplay = `${value.subdomain}.${domain}.${tld}`
                const assignedRegionDisplay = userCreatedRegionOptions.find((r) => r.value === value.assignedRegionId)?.label
                const assignedNodeId = value.assignedNodeId
                const assignedNodeDisplay =
                  userCreatedRegions.flatMap((r) => r.nodes).find((n) => n.node_id === assignedNodeId)?.name ??
                  `${assignedNodeId?.substring(0, 20)}...`

                return (
                  <Table.Tr key={value.subdomain}>
                    <Table.Td>{fullDomainDisplay}</Table.Td>
                    <Table.Td>{assignedRegionDisplay}</Table.Td>
                    <Table.Td>{assignedNodeId && assignedNodeDisplay}</Table.Td>
                    <Table.Td>Awaiting</Table.Td>
                    <Table.Td>
                      <IconEdit
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setAssignmentToEdit({ value, index })
                          open()
                        }}
                      />
                    </Table.Td>
                    <Table.Td>Delete</Table.Td>
                  </Table.Tr>
                )
              })}
            </Table.Tbody>
          </Table>
        </Group>
      </Stack>
      <Modal opened={opened} onClose={close} title="Add Available Domain" centered>
        <AvailableDomainAssignmentForm onSubmit={onSubmit} existingAssignment={assignmentToEdit?.value} />
      </Modal>
    </>
  )
}
