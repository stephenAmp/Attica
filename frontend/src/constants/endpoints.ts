export const Endpoints = {
  auth: {
  login: "/auth/session/login",
  me: "/auth/me",
  logout: "/auth/logout",
  },
  
  workspace: {
    overview: (tenant: string) => `/tenants/${tenant}/overview`,
    ingestionKeys: (tenant: string) => `/tenants/${tenant}/ingestion-keys`,
    batch: (tenant: string) => `/tenants/${tenant}/interactions/batch`,
  },

  releases: {
    urlPath: "/tenants/:tenantId/releases",
    compare: (tenantId: string) => `/tenants/${tenantId}/releases/compare`,
  },

  traces: {
    list: (tenantId: string) => `/tenants/${tenantId}/traces`,
    detail: (tenantId: string, traceId: string) =>`/tenants/${tenantId}/traces/${encodeURIComponent(traceId)}`,
  },
} as const;