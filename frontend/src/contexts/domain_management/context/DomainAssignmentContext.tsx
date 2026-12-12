import React, { createContext, useContext, useState } from "react"
import { useAppSelector } from "../../../store"
import { findDomainProviderDetail } from "../../../store/domain_management"
import { useParams } from "react-router-dom"
import { RegisteredDomainProviderDetail } from "../../../api/Api"
import { RegionWithTimestampedNodes } from "../../../store/my_regions"
import { AvailableDomainAssignmentFormValues } from "../components/AvailableDomainAssignmentForm"
import { RestrictedDomainAssignmentFormValues } from "../components/RestrictedDomainAssignmentForm"

type DomainAssignmentContextType = {
  domainRegistrationId: string | undefined
  domainProviderDetail: RegisteredDomainProviderDetail | undefined
  myNodeId: string | undefined
  userCreatedRegions: RegionWithTimestampedNodes[]
  userCreatedRegionOptions: {
    value: string
    label: string
  }[]
  availableDomainAssignments: AvailableDomainAssignmentFormValues[]
  onSubmitAvailableDomain: (data: AvailableDomainAssignmentFormValues, index: number | undefined) => void
  restrictedDomainAssignments: RestrictedDomainAssignmentFormValues[]
  onSubmitRestrictedDomain: (data: RestrictedDomainAssignmentFormValues, index: number | undefined) => void
}

// TO DO - test when registration doesn't exist

const DomainAssignmentContext = createContext<DomainAssignmentContextType | null>(null)

export const DomainAssignmentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { domainRegistrationId } = useParams()
  const myNodeId = useAppSelector((state) => state.network?.node.id)
  const domainProviderDetail = useAppSelector((state) => findDomainProviderDetail(state.registeredDomains, domainRegistrationId))
  const userCreatedRegions = useAppSelector((state) => state.my_regions.all?.filter((r) => r.region.creator_node_id === myNodeId)) ?? []
  const userCreatedRegionOptions = userCreatedRegions.map((region) => ({ value: region.region.id, label: region.region.name ?? "" }))

  const [availableDomainAssignments, setAvailableDomainAssignments] = useState<AvailableDomainAssignmentFormValues[]>([])
  const onSubmitAvailableDomain = (data: AvailableDomainAssignmentFormValues, index: number | undefined) => {
    if (index !== undefined) {
      const updatedAvailableDomainAssignments = [...availableDomainAssignments]
      updatedAvailableDomainAssignments[index] = data
      setAvailableDomainAssignments(updatedAvailableDomainAssignments)
      return
    }

    setAvailableDomainAssignments([...availableDomainAssignments, data])
  }

  const [restrictedDomainAssignments, setRestrictedDomainAssignments] = useState<RestrictedDomainAssignmentFormValues[]>([])
  const onSubmitRestrictedDomain = (data: RestrictedDomainAssignmentFormValues, index: number | undefined) => {
    if (index !== undefined) {
      const updatedRestrictedDomainAssignments = [...restrictedDomainAssignments]
      updatedRestrictedDomainAssignments[index] = data
      setRestrictedDomainAssignments(updatedRestrictedDomainAssignments)
      return
    }

    setRestrictedDomainAssignments([...restrictedDomainAssignments, data])
  }
  // To do -> onSubmit entire form button ere
  // Do checks for the duplicate domains etc
  // Set status of the entries (i.e. edited, deleted, etc)
  //  STATUS -> New, Edited, Removed, Pending, Failed, Awaiting Node IP, OK
  //  NEW -> Not persisted in API yet
  //  EDITED -> Updated from API changes
  //  REMOVED -> Removed from API
  //  PENDING -> Awaiting confirmation from Domain provider
  //  FAILED -> Domain provider API updates failed
  //  AWAITING NODE IP -> Persisted but unable to update as Node doesn't have public IP
  //  OK -> Persisted and updated in domain provider

  const onSubmitDomainAssignments = () => {
    
  }

  return (
    <DomainAssignmentContext.Provider
      value={{
        domainRegistrationId,
        domainProviderDetail,
        myNodeId,
        userCreatedRegions,
        userCreatedRegionOptions,
        availableDomainAssignments,
        onSubmitAvailableDomain,
        restrictedDomainAssignments,
        onSubmitRestrictedDomain,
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
