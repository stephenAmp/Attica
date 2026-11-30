import { useSearchParams } from "react-router-dom";
import ActiveIngestionKeys from "../features/onboarding/ActiveIngestionKeys";
import ConnectService from "./ConnectService";
import "./ConnectService.css";

interface Props {
  tenant: string;
  admin: boolean;
}

export default function IntegrationPage({ tenant, admin }: Props) {
  const [params, setParams] = useSearchParams();
  const showKeys = () => setParams({ view: "setup" }, { replace: true });

  if (admin && params.get("action") === "add-key") {
    return <ConnectService tenant={tenant} close={showKeys} />;
  }

  return (
    <div className="connect-service">
      <header className="ws-intro integration-header">
        <div>
          <h1>Ingestion keys</h1>
          <p>Manage the keys your services use to send interactions to this workspace.</p>
        </div>
        {admin && <button className="ws-primary" onClick={() => setParams({ view: "setup", action: "add-key" })}>
          Add ingestion key
        </button>}
      </header>
      {admin ? <ActiveIngestionKeys key={tenant} tenant={tenant} />
        : <p>Ask a workspace administrator to issue or revoke a service key.</p>}
    </div>
  );
}
