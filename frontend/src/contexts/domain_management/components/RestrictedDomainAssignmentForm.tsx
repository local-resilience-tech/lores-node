import { Button, Stack, TextInput } from "@mantine/core"
import { useForm } from "@mantine/form"

interface RestrictedDomainAssginmentFormProps {
  existingRestriction: RestrictedDomainAssignmentFormValues | undefined
  onSubmit: (data: RestrictedDomainAssignmentFormValues) => void
}

export interface RestrictedDomainAssignmentFormValues {
  subdomain: string
}

export function RestrictedDomainAssginmentForm({ existingRestriction, onSubmit }: RestrictedDomainAssginmentFormProps) {
  const form = useForm<RestrictedDomainAssignmentFormValues>({
    mode: "controlled",
    initialValues: {
      subdomain: existingRestriction?.subdomain ?? "",
    },
    validate: {
      subdomain: (value) => {
        if (!value) return "Subdomain required"
        return null
      },
    },
  })

  return (
    <form onSubmit={form.onSubmit((values) => onSubmit(values))}>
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
