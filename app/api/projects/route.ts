import type { Prisma } from "@prisma/client";
import { handleApiError, readJson } from "@/lib/api";
import { requireWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SERVER_APP_VARIANT } from "@/lib/product-server";
import { SETTINGS_PROJECT_PREFIX } from "@/lib/settings";

export async function GET() {
  try {
    const { workspace } = await requireWorkspace();
    const projects = await prisma.project.findMany({ where: { workspaceId: workspace.id, productVariant: SERVER_APP_VARIANT, NOT: { name: { startsWith: SETTINGS_PROJECT_PREFIX } } }, select: { id: true, name: true, version: true, createdAt: true, updatedAt: true }, orderBy: { updatedAt: "desc" } });
    return Response.json({ projects });
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  try {
    const { user, workspace } = await requireWorkspace();
    const body = await readJson<{ name?: string; data?: unknown }>(request);
    const name = body.name?.trim() || "Nova apresentação";
    if (name.length > 100) throw new Error("O nome é demasiado longo.");
    const project = await prisma.$transaction(async (tx) => {
      if (SERVER_APP_VARIANT === "training-exercises") {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
        const catalogue = await tx.project.findFirst({ where: { workspaceId: workspace.id, createdById: user.id, productVariant: "training-exercises", name: `${SETTINGS_PROJECT_PREFIX}training-catalog:${user.id}` }, select: { data: true } });
        const values = catalogue?.data as { archivedSeasons?: string[]; archivedTeams?: string[]; seasonAliases?: Record<string, string> } | undefined;
        const session = (body.data as { trainingSession?: { season?: string; team?: string } } | undefined)?.trainingSession;
        let season = session?.season || ""; const seen = new Set<string>();
        while (values?.seasonAliases?.[season] && !seen.has(season)) { seen.add(season); season = values.seasonAliases[season]; }
        if ((season && values?.archivedSeasons?.includes(season)) || (session?.team && values?.archivedTeams?.includes(session.team))) throw new Error("This team or season was removed. Select an available one before creating a project.");
      }
      return tx.project.create({ data: { name, workspaceId: workspace.id, createdById: user.id, productVariant: SERVER_APP_VARIANT, data: (body.data ?? {}) as Prisma.InputJsonValue } });
    });
    return Response.json({ project }, { status: 201 });
  } catch (error) { return handleApiError(error); }
}
