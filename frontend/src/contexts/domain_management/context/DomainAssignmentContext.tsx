import React, { createContext, useContext, useState } from "react"
import { useAppSelector } from "../../../store"
import { findDomainProviderDetail } from "../../../store/domain_management"
import { useParams } from "react-router-dom"
import { DomainAssignment, DomainAssignmentStatus, RegisteredDomainProviderDetail } from "../../../api/Api"
import { RegionWithTimestampedNodes } from "../../../store/my_regions"
import { getApi } from "../../../api"

type DomainAssignmentContextType = {
  domainRegistrationId: string | undefined
  domainProviderDetail: RegisteredDomainProviderDetail | undefined
  userCreatedRegions: RegionWithTimestampedNodes[]
  userCreatedRegionOptions: {
    value: string
    label: string
  }[]
  domainAssignments: DomainAssignment[]
  onSubmitDomainAssignment: (data: DomainAssignment) => void
  onDeleteDomainAssignment: (data: DomainAssignment) => void
  onSubmitDomainAssignmentUpdates: () => void
  periodRemovalInSubdomainRegex: RegExp
}

// TO DO - test when registration doesn't exist

const DomainAssignmentContext = createContext<DomainAssignmentContextType | null>(null)

export const DomainAssignmentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { domainRegistrationId } = useParams()
  const periodRemovalInSubdomainRegex = /[.]+$/ // strips any additional periods at the end of subdomain
  const myNodeId = useAppSelector((state) => state.network?.node.id)
  const domainProviderDetail = useAppSelector((state) => findDomainProviderDetail(state.registeredDomains, domainRegistrationId))
  const userCreatedRegions = useAppSelector((state) => state.my_regions.all?.filter((r) => r.region.creator_node_id === myNodeId)) ?? []
  const userCreatedRegionOptions = userCreatedRegions.map((region) => ({ value: region.region.id, label: region.region.name ?? "" }))

  const [domainAssignments, setDomainAssignments] = useState<DomainAssignment[]>([])
  const onSubmitDomainAssignment = (data: DomainAssignment) => {
    // Check if the domain already exists. If it's a new assignment, we return. If not, we keep the existing subdomain.
    const isDomainAlreadyPresent = domainAssignments.some((dA) => dA.subdomain === data.subdomain)
    const currentAssignmentIdx = domainAssignments.findIndex((a) => a.assignment_id === data.assignment_id)

    // TO DO -> need additional check for all nodes in the regions to see if it's already assigned to a node

    if (currentAssignmentIdx !== -1) {
      const updatedDomainAssignments = [...domainAssignments]
      updatedDomainAssignments[currentAssignmentIdx] = {
        ...data,
        subdomain: isDomainAlreadyPresent ? updatedDomainAssignments[currentAssignmentIdx].subdomain : data.subdomain,
      }
      setDomainAssignments(updatedDomainAssignments)
      return
    }

    if (isDomainAlreadyPresent) return

    setDomainAssignments([...domainAssignments, data])
  }
  const onDeleteDomainAssignment = (data: DomainAssignment) => {
    const currentAssignmentIdx = domainAssignments.findIndex((a) => a.assignment_id === data.assignment_id)

    if (currentAssignmentIdx === -1) return

    const currentAssignment = domainAssignments[currentAssignmentIdx]
    const currentDomainAssignments = [...domainAssignments]

    if (currentAssignment.status === DomainAssignmentStatus.New) {
      currentDomainAssignments.splice(currentAssignmentIdx, 1)
      setDomainAssignments(currentDomainAssignments)
    } else {
      const updatedAssignment = { ...currentAssignment, status: DomainAssignmentStatus.Deleted }
      currentDomainAssignments[currentAssignmentIdx] = updatedAssignment
      setDomainAssignments(currentDomainAssignments)
    }
  }

  // To do -> onSubmit entire form button ere
  // Also -> will need a way to signal that FAILED updates need to be re-sent
  // Maybe that should be handled at the credentials page though?
  // Need to sort out the state management for querying too
  // Need to handle the deletion too
  // Set status of the entries (i.e. edited, deleted, etc)
  //  STATUS -> New, Edited, Removed, Pending, Failed, Awaiting Node IP, OK
  //  NEW -> Not persisted in API yet
  //  EDITED -> Updated from API changes
  //  REMOVED -> Removed from API
  //  PENDING -> Awaiting confirmation from Domain provider
  //  FAILED -> Domain provider API updates failed
  //  AWAITING NODE IP -> Persisted but unable to update as Node doesn't have public IP
  //  OK -> Persisted and updated in domain provider

  // NEW, EDITED, REMOVED -> Should be sent
  // PENDING, FAILED, AWAITING NODE ID, OK -> Should not be sent

  // BACKEND SHOULD ONLY CALL API WHEN NOT A WILDCARD AND THERE'S A NODE ID
  // Update the info text in the status box with this

  const onSubmitDomainAssignmentUpdates = () => {
    const assignmentsToSubmit = domainAssignments.filter(
      (dA) => dA.status === (DomainAssignmentStatus.New || DomainAssignmentStatus.Edited || DomainAssignmentStatus.Deleted),
    )
    console.log({ assignmentsToSubmit })
    if (assignmentsToSubmit.length === 0) return

    getApi()
      .nodeStewardApi.upsertDomainAssignments(domainRegistrationId!, assignmentsToSubmit)
      .then((res) => console.log("submit res: ", res))
      .catch((err) => console.error("submit err: ", err))
  }

  return (
    <DomainAssignmentContext.Provider
      value={{
        domainRegistrationId,
        domainProviderDetail,
        userCreatedRegions,
        userCreatedRegionOptions,
        domainAssignments,
        onSubmitDomainAssignment,
        onDeleteDomainAssignment,
        onSubmitDomainAssignmentUpdates,
        periodRemovalInSubdomainRegex,
      }}
    >
      {children}
    </DomainAssignmentContext.Provider>
  )
}

export function useDomainAssignmentContext(): DomainAssignmentContextType {
  const context = useContext(DomainAssignmentContext)

  if (context === null) {
    throw new Error("useDomainAssignment must be used within DomainAssignmentProvider")
  }

  return context
}
