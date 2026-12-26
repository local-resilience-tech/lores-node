import { useForm } from "@mantine/form"
import { useState } from "react"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"
import { DomainAssignment, DomainAssignmentStatus, DomainAssignmentType } from "../../../api/Api"
import { v4 as uuidv4 } from "uuid"
import { Button, Select, Stack, Text, TextInput } from "@mantine/core"

interface AvailableDomainAssignmentFormProps {
  onSubmit: (data: DomainAssignment) => void
  existingAssignment: DomainAssignment | undefined
}

export function AvailableDomainAssignmentForm({ onSubmit, existingAssignment }: AvailableDomainAssignmentFormProps) {
  // TO DO
  // check if multiple nodes are selected for a domain
  // Need server side verification for these too
  // When editing, node assignment display isn't displayed on open
  const { userCreatedRegionOptions, userCreatedRegions, periodRemovalInSubdomainRegex } = useDomainAssignmentContext()
  const subdomainRegex = /[*]([.a-z0-9]{1,64})*/i
  const [isAssignNodeDisplayed, setIsAssignNodeDisplayed] = useState<boolean>(Boolean(existingAssignment?.assigned_node_id))

  const getRegionNodes = (): { value: string; label: string }[] =>
    userCreatedRegions
      .find((r) => r.region.id === form.getInputProps("assigned_region_id").value)
      ?.nodes.map((n) => ({ value: n.node_id, label: n.name ?? `${n.node_id.substring(0, 40)}...` })) ?? []

  const form = useForm<DomainAssignment>({
    mode: "controlled",
    initialValues: {
      assignment_id: existingAssignment?.assignment_id ?? uuidv4(),
      subdomain: existingAssignment?.subdomain ?? "",
      assigned_region_id: existingAssignment?.assigned_region_id ?? "",
      assigned_node_id: existingAssignment?.assigned_node_id ?? undefined,
      assignment_type: DomainAssignmentType.Available,
      status: existingAssignment?.status ?? DomainAssignmentStatus.New,
    },
    validate: {
      subdomain: (value) => {
        if (!value) return "Subdomain required"
        return null
      },
      assigned_region_id: (value) => {
        if (!value) return "Subdomain needs to be assigned to a region"
        return null
      },
    },
    onValuesChange: (values) => {
      if (values.subdomain && !subdomainRegex.test(values.subdomain)) {
        setIsAssignNodeDisplayed(true)
      } else {
        setIsAssignNodeDisplayed(false)
        form.setFieldValue("assignedNodeId", undefined)
      }
    },
    transformValues: (values) => ({
      ...values,
      subdomain: values.subdomain.trim().replace(periodRemovalInSubdomainRegex, ""),
      assigned_node_id: isAssignNodeDisplayed ? values.assigned_node_id : undefined,
    }),
  })

  const isExistingPersistedAssignment = existingAssignment && existingAssignment.status !== DomainAssignmentStatus.New && form.isDirty()

  return (
    <form
      onSubmit={form.onSubmit((values) =>
        onSubmit({
          ...values,
          status: isExistingPersistedAssignment ? DomainAssignmentStatus.Edited : values.status,
        }),
      )}
    >
      <Stack gap="lg">
        <TextInput
          label="Subdomain"
          description="Subdomain to be created. Using a wildcard here (*) will allow any subdomain name to be requested by a node. Add a period (.) between additional subdomains, i.e. *.anothersubdomain.andanother"
          key="subdomain"
          withAsterisk
          {...form.getInputProps("subdomain")}
        />
        <Select
          label="Region assignment"
          description="Region to assign this domain to. You can only assign domains to regions you have created"
          data={userCreatedRegionOptions}
          key="assigned_region_id"
          withAsterisk
          {...form.getInputProps("assigned_region_id")}
        />
        {isAssignNodeDisplayed && (
          <Select
            label="Node ID"
            key="assigned_node_id"
            description={
              <Text span size="xs" style={{ color: "yellow" }}>
                Warning! This domain can only be assigned to one node. You can assign it to a node here by entering the node's ID{" "}
              </Text>
            }
            disabled={!form.getInputProps("assigned_region_id").value}
            data={getRegionNodes()}
            {...form.getInputProps("assigned_node_id")}
          />
        )}
        {/*Need the DisplayActionResult here too*/}
        <Button loading={form.submitting} type="submit">
          Create subdomain
        </Button>
      </Stack>
    </form>
  )
}
