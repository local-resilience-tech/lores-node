import { ActionIcon, Group, Modal, Stack, Table, Title } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { IconEdit, IconPlus } from "@tabler/icons-react"
import { RestrictedDomainAssginmentForm, RestrictedDomainAssignmentFormValues } from "./RestrictedDomainAssignmentForm"
import { useState } from "react"
import { RegisteredDomainProviderDetail } from "../../../api/Api"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"

interface RestrictedDomainsListProps {
  domainProviderDetail: RegisteredDomainProviderDetail
}

export default function RestrictedDomainsList({ domainProviderDetail }: RestrictedDomainsListProps) {
  const [opened, { open, close }] = useDisclosure(false)

  const [restrictionToEdit, setRestrictionToEdit] = useState<{ value: RestrictedDomainAssignmentFormValues; index: number } | undefined>(
    undefined,
  )
  const { onSubmitRestrictedDomain, restrictedDomainAssignments } = useDomainAssignmentContext()

  const onSubmit = (values: RestrictedDomainAssignmentFormValues) => {
    onSubmitRestrictedDomain(values, restrictionToEdit?.index)
    close()
  }

  const { domain, tld } = domainProviderDetail
  return (
    <>
      <Stack>
        <Group justify="space-between">
          <Title order={3}>Restricted Domains</Title>
          <ActionIcon size="lg" onClick={() => open()}>
            <IconPlus />
          </ActionIcon>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Subdomain</Table.Th>
                <Table.Th>Edit</Table.Th>
                <Table.Th>Delete</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {restrictedDomainAssignments.map((value, index) => {
                const fullDomainDisplay = `${value.subdomain}.${domain}.${tld}`

                return (
                  <Table.Tr key={value.subdomain}>
                    <Table.Td>{fullDomainDisplay}</Table.Td>
                    <Table.Td>
                      <IconEdit
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setRestrictionToEdit({ value, index })
                          open()
                        }}
                      />
                    </Table.Td>
                    <Table.Td>DELETED</Table.Td>
                    <Table.Td>Awaiting</Table.Td>
                  </Table.Tr>
                )
              })}
            </Table.Tbody>
          </Table>
        </Group>
      </Stack>
      <Modal opened={opened} onClose={close} title="Add Restricted Domain" centered>
        <RestrictedDomainAssginmentForm existingRestriction={restrictionToEdit?.value} onSubmit={onSubmit} />
      </Modal>
    </>
  )
}
