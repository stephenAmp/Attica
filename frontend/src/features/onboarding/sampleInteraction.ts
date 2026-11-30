export function createSampleInteraction(endpoint: string) {
  const id = Array.from(crypto.getRandomValues(new Uint32Array(2))).join("-");
  const trace = "first-trace-" + id;
  const payload = {
    items: [{
      idempotency_key: "setup-" + id,
      interaction: {
        trace_id: trace, occurred_at: new Date().toISOString(), model: "connection-test",
        status: "success", latency_ms: 0, input_token: 0, output_token: 0, environment: "setup",
      },
    }],
  };
  const command = [
    `curl --fail-with-body '${endpoint}'`,
    '  -H "Content-Type: application/json"',
    '  -H "X-Attica-API-Key: ${ATTICA_API_KEY:?Set ATTICA_API_KEY first}"',
    "  --data '" + JSON.stringify(payload, null, 2) + "'",
  ].join(" " + String.fromCharCode(92, 10));
  return { command, trace };
}
