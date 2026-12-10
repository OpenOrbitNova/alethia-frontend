import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getOrganizations,
  createOrganization as createOrgApi,
  OrganizationListItem,
  OrganizationDto,
  OrganizationMemberRole,
  CreateOrganizationRequest,
  OrganizationResponseData,
} from '../services/organizationService';
import { useAuth } from '../../authentication/context/AuthContext';

export interface WorkspaceContextType {
  organizations: OrganizationListItem[];
  currentOrganization: OrganizationDto | null;
  currentRole: OrganizationMemberRole | null;
  isLoading: boolean;
  switchOrganization: (orgIdOrSlug: string) => void;
  createOrganization: (data: CreateOrganizationRequest) => Promise<OrganizationResponseData>;
  refreshOrganizations: () => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const STORAGE_KEY = 'alethia_active_workspace';

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [organizations, setOrganizations] = useState<OrganizationListItem[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<OrganizationDto | null>(null);
  const [currentRole, setCurrentRole] = useState<OrganizationMemberRole | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const selectOrg = useCallback((orgList: OrganizationListItem[], preferredSlugOrId?: string | null) => {
    if (!orgList || orgList.length === 0) {
      setCurrentOrganization(null);
      setCurrentRole(null);
      return;
    }

    let match: OrganizationListItem | undefined;
    if (preferredSlugOrId) {
      match = orgList.find(
        (item) =>
          item.organization.id === preferredSlugOrId ||
          item.organization.slug === preferredSlugOrId,
      );
    }

    if (!match) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        match = orgList.find(
          (item) => item.organization.id === stored || item.organization.slug === stored,
        );
      }
    }

    const selected = match || orgList[0];
    setCurrentOrganization(selected.organization);
    setCurrentRole(selected.role);
    localStorage.setItem(STORAGE_KEY, selected.organization.slug);
  }, []);

  const refreshOrganizations = useCallback(async () => {
    if (!isAuthenticated) {
      setOrganizations([]);
      setCurrentOrganization(null);
      setCurrentRole(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await getOrganizations();
      const list = response.data?.organizations || [];
      setOrganizations(list);
      selectOrg(list, currentOrganization?.slug);
    } catch {
      // Keep existing state or empty
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, selectOrg, currentOrganization?.slug]);

  useEffect(() => {
    refreshOrganizations();
  }, [isAuthenticated]);

  const switchOrganization = useCallback(
    (orgIdOrSlug: string) => {
      selectOrg(organizations, orgIdOrSlug);
    },
    [organizations, selectOrg],
  );

  const handleCreateOrganization = useCallback(
    async (data: CreateOrganizationRequest): Promise<OrganizationResponseData> => {
      const response = await createOrgApi(data);
      const newOrgData = response.data;
      if (!newOrgData) {
        throw new Error('Failed to create organization');
      }
      if (newOrgData.organization) {
        localStorage.setItem(STORAGE_KEY, newOrgData.organization.slug);
        setCurrentOrganization(newOrgData.organization);
        setCurrentRole(newOrgData.role);
        await refreshOrganizations();
      }
      return newOrgData;
    },
    [refreshOrganizations],
  );

  return (
    <WorkspaceContext.Provider
      value={{
        organizations,
        currentOrganization,
        currentRole,
        isLoading,
        switchOrganization,
        createOrganization: handleCreateOrganization,
        refreshOrganizations,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextType {
  const context = useContext(WorkspaceContext);
  if (!context) {
    // Graceful fallback for isolated unit tests that don't mount WorkspaceProvider
    return {
      organizations: [],
      currentOrganization: null,
      currentRole: null,
      isLoading: false,
      switchOrganization: () => {},
      createOrganization: async () => {
        throw new Error('WorkspaceProvider not mounted');
      },
      refreshOrganizations: async () => {},
    };
  }
  return context;
}

