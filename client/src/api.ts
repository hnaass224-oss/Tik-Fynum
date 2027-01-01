// Standalone RPC client: POST {action, args} to ./actions.
export const api: any = new Proxy({}, {
  get: (_t, action: string) => async (args: unknown = {}) => {
    const res = await fetch("./actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, args }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any)?.error || `Request failed (${res.status})`);
    return data;
  },
});
