import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { batchIngestionUrl } from "../api/workspace";
import { ingestionKeysQuery, issueServiceKey } from "../api/ingestionKeys";
import { getTrace } from "../api/traces";
import { createSampleInteraction } from "../features/onboarding/sampleInteraction";
import unboxing from "../assets/doodle-unboxing.svg";
import sprinting from "../assets/doodle-sprinting.svg";
import meditating from "../assets/doodle-meditating.svg";
import "./ConnectService.css";

const steps = [
  { label: "Service key", title: "Name your service key", image: unboxing },
  { label: "Test interaction", title: "Send a test interaction", image: sprinting },
  { label: "Verification", title: "Check the connection", image: meditating },
] as const;

interface Props {
  tenant: string;
  close: () => void;
}

export default function ConnectService({ tenant, close }: Props) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const heading = useRef<HTMLHeadingElement>(null);
  const [name, setName] = useState("");
  const queryClient = useQueryClient();
  const [issuedKey, setIssuedKey] = useState<{ id: string; secret: string }>();
  const secret = issuedKey?.secret ?? "";
  const [issuing, setIssuing] = useState(false);
  const [keyError, setKeyError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [sample] = useState(() => createSampleInteraction(batchIngestionUrl(tenant)));
  const verification = useQuery({
    queryKey: ["setup-trace", tenant, sample.trace],
    queryFn: ({ signal }) => getTrace(tenant, sample.trace, signal),
    enabled: step === 2,
    refetchInterval: query => query.state.data?.calls.length ? false : 8000,
    retry: false,
  });
  const verified = Boolean(verification.data?.calls.length);

  function moveTo(next: number) {
    setFeedback("");
    setDirection(next > step ? "forward" : "back");
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function issue(event: FormEvent) {
    event.preventDefault();
    if (issuing || !name.trim()) return;
    setIssuing(true);
    setKeyError("");
    try {
      setIssuedKey(await issueServiceKey(tenant, name.trim()));
      void queryClient.invalidateQueries({ queryKey: ingestionKeysQuery(tenant) });
    } catch (error) {
      const status = isAxiosError(error) && error.response?.status;
      setKeyError(status === 403 ? "An administrator must issue this key."
        : status === 401 ? "Your session expired. Sign in again to create a key."
        : "Key creation could not be confirmed. Check the service before requesting another key.");
    } finally {
      setIssuing(false);
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(label + " copied.");
    } catch {
      setFeedback("Clipboard unavailable. Select the text and copy it manually.");
    }
  }

  return <div className="connect-service">
    <header className="ws-intro">
      <div><h1>Add ingestion key</h1><p>Create a key for one service, then verify its first interaction.</p></div>

    </header>

    <ol className="connect-progress" aria-label="Setup progress">
      {steps.map(({ label }, index) => (
        <li key={label} aria-current={step === index ? "step" : undefined}>
          <span aria-hidden="true">{index + 1}</span>{label}
        </li>
      ))}
    </ol>
    <section key={step} className="connect-stage" data-direction={direction} aria-labelledby="connect-heading">
      <h2 id="connect-heading" ref={heading} tabIndex={-1}>{steps[step].title}</h2>
      <div className="connect-steps">
        {step === 0 && <>
        <p>Choose a name you’ll recognize when you review or revoke this key.</p>
        {secret ? <div>
          <label htmlFor="issued-key">Save this key now. It’s shown once.</label>
          <div className="connect-input"><input id="issued-key" value={secret} readOnly onFocus={e => e.target.select()} />
          <button onClick={() => copy(secret, "Key")}>Copy key</button></div>
        </div> : <form onSubmit={issue}>
          <label htmlFor="service-name">Service name</label>
          <div className="connect-input"><input id="service-name" placeholder="support-api-dev" maxLength={100}
            required value={name} onChange={e => setName(e.target.value)} />
          <button className="ws-primary" disabled={issuing || !name.trim()}>{issuing ? "Creating…" : "Create key"}</button></div>
        </form>}
        {keyError && <p role="alert">{keyError}</p>}
        </>}
        {step === 1 && <>
        <p>Set <code>ATTICA_API_KEY</code> in your terminal environment, then run this metadata-only example. Repeating it records the interaction once.</p>
        <details><summary>View curl command</summary><pre tabIndex={0} aria-label="Sample curl command">{sample.command}</pre></details>
        <button onClick={() => copy(sample.command, "Command")}>Copy command</button>
        </>}
        {step === 2 && <>
        <p role="status" className={verified ? "connect-verified" : undefined}>{verified ? "Test interaction received." : verification.isError
          ? "Could not check the test trace. Try again." : "Waiting for the test interaction from this command…"}</p>
        <div className="connect-actions">{verified ? <Link to={"?view=traces&trace=" + encodeURIComponent(sample.trace)}>Open test trace →</Link>
          : <button disabled={verification.isFetching} onClick={() => verification.refetch()}>{verification.isFetching ? "Checking…" : "Check now"}</button>}
</div>
        </>}
        <p role="status" className="connect-feedback">{feedback}</p>
      </div>
      <img src={steps[step].image} alt="" className="connect-art" />
    </section>
    <footer className="connect-controls">
      <button disabled={issuing} onClick={close}>{issuedKey ? "Return to keys" : "Cancel"}</button>
      {step > 0 && <button onClick={() => moveTo(step - 1)}>Back</button>}
      {step < 2 && (step !== 0 || secret) && (
        <button className="ws-primary" disabled={issuing} onClick={() => moveTo(step + 1)}>
          {step === 1 ? "Verify interaction" : "Continue"}
        </button>
      )}
    </footer>
  </div>;
}
