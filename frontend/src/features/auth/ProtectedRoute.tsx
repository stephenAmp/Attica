import {
  Navigate,
  Outlet,
  useLocation,
  useParams,
} from "react-router-dom";

import { useAuth } from "./useAuth";
import { AppPaths } from "../../constants/routes";


export default function ProtectedRoute() {
  const { user, isLoading, isError } = useAuth();

  const location = useLocation();
  const { tenantId } = useParams();

  if (isLoading) {
    return <div>Loading Attica...</div>;
  }

  if (isError) {
    return <div>Unable to verify your session. Please refresh.</div>;
  }

  if (!user) {
    const returnTo =
      location.pathname +
      location.search +
      location.hash;

    return (
      <Navigate
        to={`${AppPaths.login}?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    );
  }

  if (tenantId && tenantId !== user.workspace.id) {
    return <div>You do not have access to this workspace.</div>;
  }

  return <Outlet />;
}