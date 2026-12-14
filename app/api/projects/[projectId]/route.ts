import type { Prisma } from "@prisma/client";
import { handleApiError, readJson } from "@/lib/api";
import { requireWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SETTINGS_PROJECT_PREFIX } from "@/lib/settings";
import { SERVER_APP_VARIANT } from "@/lib/product-server";

interface Context { params: Promise<{ projectId: string }> }

export async function GET(_: Request, context: Context) {
  try {
    const { workspace } = await requireWorkspace();
    const { projectId } = await context.params;
    const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId: workspace.id, productVariant: SERVER_APP_VARIANT } });
    if (!project) return Response.json({ error: "Projeto não encontrado." }, { status: 404 });
    return Response.json({ project });
  } catch (error) { return handleApiError(error); }
}

export async function PUT(request: Request, context: Context) {
  try {
    const { workspace } = await requireWorkspace();
    const { projectId } = await context.params;
    const existing = await prisma.project.findFirst({ where: { id: projectId, workspaceId: workspace.id, productVariant: SERVER_APP_VARIANT }, select: { id: true, createdById: true } });
    if (!existing) return Response.json({ error: "Projeto não encontrado." }, { status: 404 });
    const body = await readJson<{ name?: string; data?: unknown; version?: number }>(request);
    let savedData = body.data;
    if (SERVER_APP_VARIANT === "training-exercises" && savedData && typeof savedData === "object") {
      const original = savedData as Record<string, unknown>;
      const session = original.trainingSession as { season?: string } | undefined;
      if (session?.season) {
        const settings = await prisma.project.findFirst({ where: { workspaceId: workspace.id, createdById: existing.createdById, name: `${SETTINGS_PROJECT_PREFIX}training-catalog:${existing.createdById}`, productVariant: "training-exercises" }, select: { data: true } });
        const aliases = (settings?.data as { seasonAliases?: Record<string, string> } | undefined)?.seasonAliases ?? {};
        let current = session.season; const visited = new Set<string>();
        while (aliases[current] && !visited.has(current)) { visited.add(current); current = aliases[current]; }
        if (current !== session.season) savedData = { ...original, trainingSession: { ...session, season: current } };
      }
    }
    const project = await prisma.project.update({ where: { id: projectId }, data: { name: body.name?.trim(), data: savedData as Prisma.InputJsonValue, version: { increment: 1 } } });
    return Response.json({ project });
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(_: Request, context: Context) {
  try {
    const { workspace } = await requireWorkspace();
    const { projectId } = await context.params;
    await prisma.project.deleteMany({ where: { id: projectId, workspaceId: workspace.id, productVariant: SERVER_APP_VARIANT } });
    return Response.json({ ok: true });
  } catch (error) { return handleApiError(error); }
}
