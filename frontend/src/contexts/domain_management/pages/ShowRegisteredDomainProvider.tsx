import { ActionIcon, Button, Container, Group, Stack, Text, Title } from "@mantine/core"
import { useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { IconEdit } from "@tabler/icons-react"
import AvailableDomainsList from "../components/AvailableDomainsList"
import RestrictedDomainsList from "../components/RestrictedDomainsList"
import { DomainAssignmentProvider, useDomainAssignmentContext } from "../context/DomainAssignmentContext"

export default function ShowRegisteredDomainProvider() {
  return (
    <DomainAssignmentProvider>
      <RegisteredDomainProvider />
    </DomainAssignmentProvider>
  )
}

function RegisteredDomainProvider() {
  const navigate = useNavigate()
  const { onSubmitDomainAssignmentUpdates, userCreatedRegions, domainProviderDetail } = useDomainAssignmentContext()

  useEffect(() => {
    if (!domainProviderDetail) {
      navigate("/node/domain_management")
    }
  }, [domainProviderDetail, navigate])

  // UP TO ->
  // Registered domains aren't loading now until you reclick the Domain Assignments link
  // There's something weird happening since adding the domain assignment details
  return (
    <Container>
      <Stack gap="xl">
        <Group justify="space-between">
          <Stack>
            <Title order={1}>Provider: {domainProviderDetail?.domain_provider}</Title>
            <Title order={2} c="dimmed" fz="xl">
              Account: {domainProviderDetail?.username}
            </Title>
            <Title c="dimmed" fz="xl" order={3}>
              Domain: {domainProviderDetail?.domain}.{domainProviderDetail?.tld}
            </Title>
          </Stack>
          <ActionIcon size="lg" onClick={() => navigate("./edit")}>
            <IconEdit />
          </ActionIcon>
        </Group>

        <Stack gap="xl">
          {userCreatedRegions.length ? (
            <>
              <AvailableDomainsList userCreatedRegions={userCreatedRegions} domainProviderDetail={domainProviderDetail!} />
              <RestrictedDomainsList domainProviderDetail={domainProviderDetail!} />
              <Button onClick={() => onSubmitDomainAssignmentUpdates()}>Submit updates</Button>
            </>
          ) : (
            <Text style={{ color: "yellow" }}>
              No regions have been created by this node. Once region(s) have been created, you can configure domains.
            </Text>
          )}
        </Stack>
      </Stack>
    </Container>
  )
}
