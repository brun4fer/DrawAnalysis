import type { Prisma } from "@prisma/client";
import { handleApiError, readJson } from "@/lib/api";
import { requireWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SETTINGS_PROJECT_PREFIX } from "@/lib/settings";

const nameFor = (id: string) => `${SETTINGS_PROJECT_PREFIX}training-catalog:${id}`;

export async function GET() {
  try {
    const { user, workspace } = await requireWorkspace();
    const record = await prisma.project.findFirst({ where: { workspaceId: workspace.id, createdById: user.id, name: nameFor(user.id), productVariant: "training-exercises" }, select: { data: true } });
    const data = record?.data as { seasons?: unknown; teams?: unknown } | undefined;
    return Response.json({ seasons: Array.isArray(data?.seasons) ? data.seasons : [], teams: Array.isArray(data?.teams) ? data.teams : [] });
  } catch (error) { return handleApiError(error); }
}

export async function PUT(request: Request) {
  try {
    const { user, workspace } = await requireWorkspace();
    const body = await readJson<{ seasons?: unknown; teams?: unknown }>(request);
    const parse = (value: unknown) => {
      if (!Array.isArray(value) || value.length > 200 || value.some((entry) => typeof entry !== "string" || !entry.trim() || entry.length > 100)) throw new Error("Invalid training catalogue.");
      return [...new Set(value.map((entry: string) => entry.trim()))];
    };
    const where = { workspaceId: workspace.id, createdById: user.id, name: nameFor(user.id), productVariant: "training-exercises" };
    const current = await prisma.project.findFirst({ where, select: { id: true, data: true } });
    const previous = current?.data as { seasons?: unknown; teams?: unknown } | undefined;
    const data = { seasons: parse([...(Array.isArray(previous?.seasons) ? previous.seasons : []), ...parse(body.seasons)]), teams: parse([...(Array.isArray(previous?.teams) ? previous.teams : []), ...parse(body.teams)]) } as Prisma.InputJsonValue;
    if (current) await prisma.project.update({ where: { id: current.id }, data: { data } });
    else await prisma.project.create({ data: { ...where, data } });
    return Response.json({ ok: true, ...data as { seasons: string[]; teams: string[] } });
  } catch (error) { return handleApiError(error); }
}
