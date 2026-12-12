import { ActionIcon, Button, Container, Group, Stack, Text, Title } from "@mantine/core"
import { useNavigate, useParams } from "react-router-dom"
import { useAppSelector } from "../../../store"
import { useEffect } from "react"
import { findDomainProviderDetail } from "../../../store/domain_management"
import { IconEdit } from "@tabler/icons-react"
import AvailableDomainsList from "../components/AvailableDomainsList"
import RestrictedDomainsList from "../components/RestrictedDomainsList"
import { DomainAssignmentProvider } from "../context/DomainAssignmentContext"

export default function ShowRegisteredDomainProvider() {
  const { domainRegistrationId } = useParams()
  const navigate = useNavigate()
  const domainProviderDetail = useAppSelector((state) => findDomainProviderDetail(state.registeredDomains, domainRegistrationId))
  const myNodeId = useAppSelector((state) => state.network?.node.id)
  const userCreatedRegions = useAppSelector((state) => state.my_regions.all?.filter((r) => r.region.creator_node_id === myNodeId)) ?? []

  useEffect(() => {
    if (!domainProviderDetail) {
      navigate("/node/domain_management")
    }
  }, [domainRegistrationId, domainProviderDetail, navigate])

  // UP TO ->
  // Need handling for submit
  // Get some of the vals above from context
  return (
    <DomainAssignmentProvider>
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
                {/*Need to check if this should be enabled at higher level*/}
                <Button>Submit updates</Button>
              </>
            ) : (
              <Text style={{ color: "yellow" }}>
                No regions have been created by this node. Once region(s) have been created, you can configure domains.
              </Text>
            )}
          </Stack>
        </Stack>
      </Container>
    </DomainAssignmentProvider>
  )
}
