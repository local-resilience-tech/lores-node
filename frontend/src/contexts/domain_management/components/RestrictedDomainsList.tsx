import { ActionIcon, Group, Modal, Stack, Table, Title } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { IconEdit, IconPlus, IconX } from "@tabler/icons-react"
import { RestrictedDomainAssginmentForm } from "./RestrictedDomainAssignmentForm"
import { useState } from "react"
import { DomainAssignment, DomainAssignmentType, RegisteredDomainProviderDetail } from "../../../api/Api"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"

interface RestrictedDomainsListProps {
  domainProviderDetail: RegisteredDomainProviderDetail
}

export default function RestrictedDomainsList({ domainProviderDetail }: RestrictedDomainsListProps) {
  const [opened, { open, close }] = useDisclosure(false)

  const [restrictionToEdit, setRestrictionToEdit] = useState<DomainAssignment | undefined>(undefined)
  const { onSubmitDomainAssignment, domainAssignments, onDeleteDomainAssignment } = useDomainAssignmentContext()

  const onSubmit = (values: DomainAssignment) => {
    onSubmitDomainAssignment(values)
    close()
  }

  const { domain, tld } = domainProviderDetail
  return (
    <>
      <Stack>
        <Group justify="space-between">
          <Title order={3}>Restricted Domains</Title>
          <ActionIcon
            size="lg"
            onClick={() => {
              setRestrictionToEdit(undefined)
              open()
            }}
          >
            <IconPlus />
          </ActionIcon>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Subdomain</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Edit</Table.Th>
                <Table.Th>Delete</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {domainAssignments
                .filter((a) => a.assignment_type === DomainAssignmentType.Restricted)
                .map((value) => {
                  const fullDomainDisplay = `${value.subdomain}.${domain}.${tld}`

                  return (
                    <Table.Tr key={value.subdomain}>
                      <Table.Td>{fullDomainDisplay}</Table.Td>
                      <Table.Td>{value.status}</Table.Td>
                      <Table.Td>
                        <IconEdit
                          style={{ cursor: "pointer" }}
                          onClick={() => {
                            setRestrictionToEdit(value)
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
      <Modal opened={opened} onClose={close} title="Add Restricted Domain" centered>
        <RestrictedDomainAssginmentForm existingRestriction={restrictionToEdit} onSubmit={onSubmit} />
      </Modal>
    </>
  )
}
