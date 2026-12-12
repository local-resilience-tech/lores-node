import { Button, Select, Stack, Text, TextInput } from "@mantine/core"
import { useForm } from "@mantine/form"
import { useState } from "react"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"

interface AvailableDomainAssignmentFormProps {
  onSubmit: (data: AvailableDomainAssignmentFormValues) => void
  existingAssignment: AvailableDomainAssignmentFormValues | undefined
}

// this will probably come from the API type
export interface AvailableDomainAssignmentFormValues {
  subdomain: string
  assignedRegionId: string
  assignedNodeId: string | undefined
}

export function AvailableDomainAssignmentForm({ onSubmit, existingAssignment }: AvailableDomainAssignmentFormProps) {
  // TO DO - Check there's not an existing domain already created with that name
  // check if multiple nodes are selected for a domain
  // Need server side verification for these too
  const { userCreatedRegionOptions, userCreatedRegions } = useDomainAssignmentContext()
  const subdomainRegex = /[*]([.a-z0-9]{1,64})*/i

  const [isAssignNodeDisplayed, setIsAssignNodeDisplayed] = useState<boolean>(Boolean(existingAssignment?.assignedNodeId))

  const getRegionNodes = (): { value: string; label: string }[] =>
    userCreatedRegions
      .find((r) => r.region.id === form.getInputProps("assignedRegionId").value)
      ?.nodes.map((n) => ({ value: n.node_id, label: n.name ?? `${n.node_id.substring(0, 40)}...` })) ?? []

  const form = useForm<AvailableDomainAssignmentFormValues>({
    mode: "controlled",
    initialValues: {
      subdomain: existingAssignment?.subdomain ?? "",
      assignedRegionId: existingAssignment?.assignedRegionId ?? "",
      assignedNodeId: existingAssignment?.assignedNodeId ?? undefined,
    },
    validate: {
      subdomain: (value) => {
        if (!value) return "Subdomain required"
        return null
      },
      assignedRegionId: (value) => {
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
      assignedNodeId: isAssignNodeDisplayed ? values.assignedNodeId : undefined,
    }),
  })

  return (
    <form onSubmit={form.onSubmit((values) => onSubmit(values))}>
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
          key="assignedRegionId"
          withAsterisk
          {...form.getInputProps("assignedRegionId")}
        />
        {isAssignNodeDisplayed && (
          <Select
            label="Node ID"
            key="assignedNodeId"
            description={
              <Text span size="xs" style={{ color: "yellow" }}>
                Warning! This domain can only be assigned to one node. You can assign it to a node here by entering the node's ID{" "}
              </Text>
            }
            disabled={!form.getInputProps("assignedRegionId").value}
            data={getRegionNodes()}
            {...form.getInputProps("assignedNodeId")}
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
