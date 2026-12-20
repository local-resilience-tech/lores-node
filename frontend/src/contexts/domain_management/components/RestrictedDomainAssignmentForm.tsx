import { useForm } from "@mantine/form"
import { DomainAssignment, DomainAssignmentStatus, DomainAssignmentType } from "../../../api/Api"
import { v4 as uuidv4 } from "uuid"
import { Button, Stack, TextInput } from "@mantine/core"
import { useDomainAssignmentContext } from "../context/DomainAssignmentContext"

interface RestrictedDomainAssginmentFormProps {
  existingRestriction: DomainAssignment | undefined
  onSubmit: (data: DomainAssignment) => void
}

export function RestrictedDomainAssginmentForm({ existingRestriction, onSubmit }: RestrictedDomainAssginmentFormProps) {
  const { periodRemovalInSubdomainRegex } = useDomainAssignmentContext()
  const form = useForm<DomainAssignment>({
    mode: "controlled",
    initialValues: {
      assignment_id: existingRestriction?.assignment_id ?? uuidv4(),
      subdomain: existingRestriction?.subdomain ?? "",
      assignment_type: DomainAssignmentType.Restricted,
      status: existingRestriction?.status ?? DomainAssignmentStatus.New,
    },
    validate: {
      subdomain: (value) => {
        if (!value) return "Subdomain required"
        return null
      },
    },
    transformValues: (values) => ({
      ...values,
      subdomain: values.subdomain.trim().replace(periodRemovalInSubdomainRegex, ""),
    }),
  })

  const isExistingAssignment = existingRestriction && !(existingRestriction.status === DomainAssignmentStatus.New) && form.isDirty()

  return (
    <form
      onSubmit={form.onSubmit((values) =>
        onSubmit({ ...values, status: isExistingAssignment ? DomainAssignmentStatus.Edited : values.status }),
      )}
    >
      <Stack gap="lg">
        <TextInput
          label="Subdomain"
          description="Subdomain to be restricted. This subdomain will not be assignable to a node. Use this for protecting important subdomains from being claimed."
          key="subdomain"
          withAsterisk
          {...form.getInputProps("subdomain")}
        />
        {/*Need the DisplayActionResult here too*/}
        <Button loading={form.submitting} type="submit">
          Restrict subdomain
        </Button>
      </Stack>
    </form>
  )
}
