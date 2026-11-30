import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import WorkspacePage from "../pages/WorkspacePage";

import ProtectedRoute from "../features/auth/ProtectedRoute";
import { useAuth } from "../features/auth/useAuth";

import { AppPaths } from "../constants/routes";


function HomeRedirect() {
  const { user, isLoading, isError } = useAuth();

  if (isLoading) {
    return <div>Loading Attica...</div>;
  }

  if (isError) {
    return <div>Unable to connect to Attica.</div>;
  }

  return (
    <Navigate
      to={
        user
          ? AppPaths.workspace.url(user.workspace.id)
          : AppPaths.login
      }
      replace
    />
  );
}


function ReleasesPlaceholder() {
  const location = useLocation();

  return (
    <div>
      <h1>Releases</h1>
      <p>Release comparison is coming soon.</p>

      <pre>{location.search}</pre>
    </div>
  );
}


export default function AppRoutes() {
  return (
    <Routes>
      <Route
        path={AppPaths.home}
        element={<HomeRedirect />}
      />

      <Route
        path={AppPaths.login}
        element={<LoginPage />}
      />

      <Route element={<ProtectedRoute />}>
        <Route
          path={AppPaths.workspace.path}
          element={<WorkspacePage />}
        />

        <Route
          path={AppPaths.releases.path}
          element={<ReleasesPlaceholder />}
        />
      </Route>

      <Route
        path="*"
        element={<h1>Page not found</h1>}
      />
    </Routes>
  );
}