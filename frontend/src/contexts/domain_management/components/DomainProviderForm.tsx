import { Stack, PasswordInput, Button, Select, TextInput } from "@mantine/core"
import { useForm } from "@mantine/form"
import { ActionPromiseResult, DisplayActionResult, useOnSubmitWithResult } from "../../../components"
import { DomainManagementCredentials, DomainProvider, RegisteredDomainProviderDetail } from "../../../api/Api"
import { useAppSelector } from "../../../store"

interface DomainProviderFormProps {
  registeredDomainProviderDetail?: RegisteredDomainProviderDetail
  onSubmit: (values: DomainManagementCredentials) => Promise<ActionPromiseResult | void>
}

export function DomainProviderForm({ onSubmit, registeredDomainProviderDetail }: DomainProviderFormProps) {
  const [actionResult, onSubmitWithResult] = useOnSubmitWithResult<DomainManagementCredentials>(onSubmit)
  const providers = useAppSelector((state) => state.registeredDomains.availableDomainProviders) ?? []

  const form = useForm<DomainManagementCredentials>({
    mode: "controlled",
    initialValues: {
      provider: (registeredDomainProviderDetail?.domain_provider as DomainProvider) ?? providers[0],
      username: registeredDomainProviderDetail?.username ?? "",
      credential: registeredDomainProviderDetail?.credential ?? "",
      domain: registeredDomainProviderDetail?.domain ?? "",
      tld: registeredDomainProviderDetail?.tld ?? "",
    },
    validate: {
      provider: (value) => {
        if (!value) return "Provider required"
        return null
      },
      username: (value) => {
        if (!value) return "Username is required"
        return null
      },
      credential: (value) => {
        if (!value) return "Credential is required"
        return null
      },
      domain: (value) => {
        if (!value) return "Domain is required"
        return null
      },
      tld: (value) => {
        if (!value) return "TLD is required"
        return null
      },
    },
  })

  return (
    <form onSubmit={form.onSubmit(onSubmitWithResult)}>
      <Stack gap="lg">
        <Select
          label="Domain provider"
          key="provider"
          description="Select the domain provider to authenticate with."
          data={providers}
          withAsterisk
          disabled={Boolean(registeredDomainProviderDetail?.domain_provider)}
          {...form.getInputProps("provider")}
        />
        <TextInput
          label="Username"
          description="Username for the account"
          key="username"
          withAsterisk
          {...form.getInputProps("username")}
        />
        <PasswordInput
          label="Credential"
          description="Credential used to authenticate with the domain provider. This may be an API key or password."
          key="credential"
          withAsterisk
          {...form.getInputProps("credential")}
        />
        <TextInput
          label="TLD"
          description="Enter the top level domain (TLD) for this account. i.e. com, au, org"
          key="tld"
          withAsterisk
          {...form.getInputProps("tld")}
        />
        <TextInput
          label="Domain"
          description={`The publicly registered domain name. Ensure it matches exactly as set in your ${form.getInputProps("provider").value ?? "domain providers"} account`}
          key="domain"
          withAsterisk
          {...form.getInputProps("domain")}
        />
        <DisplayActionResult result={actionResult} />
        <Button loading={form.submitting} type="submit">
          {registeredDomainProviderDetail ? "Update provider details" : "Store provider details"}
        </Button>
      </Stack>
    </form>
  )
}
