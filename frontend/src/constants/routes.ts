export const AppPaths = {
  home: "/",
  login: "/login",

  workspace: {
    path: "/tenants/:tenantId",

    url: (tenantId: string) =>
      `/tenants/${tenantId}`,
  },

  releases: {
    path: "/tenants/:tenantId/releases",

    url: (tenantId: string) =>
      `/tenants/${tenantId}/releases`,
  },
} as const;