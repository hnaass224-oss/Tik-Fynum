// Standalone action client: POSTs { action, args } to ./actions.
type AnyArgs = Record<string, unknown>;
async function call(action: string, args: AnyArgs): Promise<unknown> {
  const res = await fetch("./actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args: args ?? {} }),
  });
  if (!res.ok) throw new Error(`action ${action} failed: ${res.status}`);
  return res.json();
}
export const api = new Proxy(
  {},
  { get: (_t, prop: string) => (args: AnyArgs) => call(prop, args) },
) as Record<string, (args: AnyArgs) => Promise<never>>;
