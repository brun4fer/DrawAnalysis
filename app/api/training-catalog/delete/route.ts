import { requireWorkspace } from "@/lib/auth";
import { handleApiError, readJson } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { user } = await requireWorkspace();
    const deletion = await readJson<{ kind?: string; id?: string; operationId?: string; deleteAssociated?: boolean }>(request);
    if (!user.ssoSubject) throw new Error("Sign in through All-in-One before deleting items from both applications.");
    if (!["player", "season", "team"].includes(deletion.kind || "") || typeof deletion.id !== "string" || !deletion.id || typeof deletion.operationId !== "string" || !/^[0-9a-f-]{36}$/i.test(deletion.operationId) || typeof deletion.deleteAssociated !== "boolean") throw new Error("Invalid deletion request.");
    const url = process.env.LIVE_TRAINING_SYNC_URL?.trim(); const secret = process.env.TRAINING_PLAN_SYNC_SECRET?.trim();
    if (!url || !secret) throw new Error("Live Training is not configured. Nothing was deleted.");
    const origin = new URL(url);
    if (origin.protocol !== "https:" && !(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname))) throw new Error("Invalid Live Training URL.");
    const response = await fetch(new URL("/api/training-sync/internal/delete", origin), { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` }, body: JSON.stringify({ ssoSubject: user.ssoSubject, deletion }), cache: "no-store", signal: AbortSignal.timeout(55000) });
    const result = await response.json().catch(() => null) as { error?: string } | null;
    if (!response.ok) return Response.json({ error: result?.error || "Could not finish deletion in both applications. Try again." }, { status: response.status });
    return Response.json({ ok: true });
  } catch (error) { return handleApiError(error); }
}
