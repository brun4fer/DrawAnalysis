import "server-only";

export async function syncLiveTraining(ssoSubject: string | null) {
  const base = process.env.LIVE_TRAINING_SYNC_URL?.trim();
  const secret = process.env.TRAINING_PLAN_SYNC_SECRET?.trim();
  if (!ssoSubject) return "Sign in through All-in-One to synchronize with Live Training.";
  if (!base || !secret) return "Live Training synchronization is not configured.";
  try {
    const origin = new URL(base);
    if (origin.protocol !== "https:" && !(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname))) throw new Error("Invalid Live Training URL.");
    const response = await fetch(new URL("/api/training-sync/internal", origin), { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` }, body: JSON.stringify({ ssoSubject }), cache: "no-store", signal: AbortSignal.timeout(8000) });
    const result = await response.json() as { error?: string; status?: string };
    if (!response.ok) return result.error || "Could not synchronize Live Training.";
    if (result.status === "unlinked") return "Link a Training Exercises team in Live Training to enable synchronization.";
    if (result.status === "different-owner") return "This Live Training workspace is linked to another account.";
    return null;
  } catch { return "Could not reach Live Training. Your changes remain saved and will be synchronized later."; }
}
