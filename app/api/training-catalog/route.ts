import type { Prisma } from "@prisma/client";
import { handleApiError, readJson } from "@/lib/api";
import { requireWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncLiveTraining } from "@/lib/training-live-sync";
import { SETTINGS_PROJECT_PREFIX } from "@/lib/settings";

const nameFor = (id: string) => `${SETTINGS_PROJECT_PREFIX}training-catalog:${id}`;

export async function GET() {
  try {
    const { user, workspace } = await requireWorkspace();
    const syncError = await syncLiveTraining(user.ssoSubject);
    const record = await prisma.project.findFirst({ where: { workspaceId: workspace.id, createdById: user.id, name: nameFor(user.id), productVariant: "training-exercises" }, select: { data: true, version: true } });
    const data = record?.data as { seasons?: unknown; teams?: unknown; favorites?: unknown; players?: unknown } | undefined;
    return Response.json({ syncError, catalogVersion: record?.version ?? null, seasons: Array.isArray(data?.seasons) ? data.seasons : [], teams: Array.isArray(data?.teams) ? data.teams : [], favorites: Array.isArray(data?.favorites) ? data.favorites : [], players: Array.isArray(data?.players) ? data.players : [] });
  } catch (error) { return handleApiError(error); }
}

export async function PUT(request: Request) {
  try {
    const { user, workspace } = await requireWorkspace();
    const body = await readJson<{ seasons?: unknown; teams?: unknown; favorites?: unknown; players?: unknown; catalogVersion?: number | null; restoreSeasons?: unknown; restoreTeams?: unknown }>(request);
    const parse = (value: unknown) => {
      if (!Array.isArray(value) || value.length > 200 || value.some((entry) => typeof entry !== "string" || !entry.trim() || entry.length > 100)) throw new Error("Invalid training catalogue.");
      return [...new Set(value.map((entry: string) => entry.trim()))];
    };
    if (body.players !== undefined) {
      if (!Array.isArray(body.players) || body.players.length > 500) throw new Error("Invalid player list.");
      const ids = new Set<string>();
      for (const value of body.players) {
        if (!value || typeof value !== "object") throw new Error("Invalid player.");
        const player = value as Record<string, unknown>;
        if (typeof player.id !== "string" || !player.id || player.id.length > 100 || ids.has(player.id) || typeof player.name !== "string" || !player.name.trim() || player.name.length > 120 || typeof player.team !== "string" || !player.team.trim() || player.team.length > 100) throw new Error("Invalid player identity.");
        ids.add(player.id);
        if (player.number !== undefined && (typeof player.number !== "string" || (player.number !== "" && (!/^\d+$/.test(player.number) || Number(player.number) > 999)))) throw new Error("Invalid player number.");
        if (player.position !== undefined && (typeof player.position !== "string" || player.position.length > 100)) throw new Error("Invalid player position.");
        if (player.photo !== undefined && (typeof player.photo !== "string" || player.photo.length > 150000 || (player.photo !== "" && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(player.photo)))) throw new Error("Invalid player photo.");
      }
    }
    const where = { workspaceId: workspace.id, createdById: user.id, name: nameFor(user.id), productVariant: "training-exercises" };
    const current = await prisma.project.findFirst({ where, select: { id: true, data: true, version: true } });
    if (body.players !== undefined && body.catalogVersion !== (current?.version ?? null)) return Response.json({ error: "The player catalogue changed. Reload and retry." }, { status: 409 });
    const previous = current?.data as { seasons?: unknown; teams?: unknown; favorites?: unknown; players?: unknown; archivedSeasons?: string[]; archivedTeams?: string[]; seasonAliases?: Record<string, string> } | undefined;
    const restoreSeasons = body.restoreSeasons === undefined ? [] : parse(body.restoreSeasons);
    const restoreTeams = body.restoreTeams === undefined ? [] : parse(body.restoreTeams);
    if (restoreSeasons.some((name) => !parse(body.seasons).includes(name)) || restoreTeams.some((name) => !parse(body.teams).includes(name))) throw new Error("Invalid restoration request.");
    const archivedSeasons = (previous?.archivedSeasons ?? []).filter((name) => !restoreSeasons.includes(name));
    const archivedTeams = (previous?.archivedTeams ?? []).filter((name) => !restoreTeams.includes(name));
    const isArchivedSeason = (name: string) => { let currentName = name; const visited = new Set<string>(); while (previous?.seasonAliases?.[currentName] && !visited.has(currentName)) { visited.add(currentName); currentName = previous.seasonAliases[currentName]; } return archivedSeasons.includes(currentName); };
    const data = { ...(previous ?? {}), archivedSeasons, archivedTeams, seasons: parse([...(Array.isArray(previous?.seasons) ? previous.seasons : []), ...parse(body.seasons)]).filter((name) => !isArchivedSeason(name)), teams: parse([...(Array.isArray(previous?.teams) ? previous.teams : []), ...parse(body.teams)]).filter((name) => !archivedTeams.includes(name)), favorites: Array.isArray(body.favorites) ? body.favorites.slice(0, 40) : (Array.isArray(previous?.favorites) ? previous.favorites : []), players: Array.isArray(body.players) ? body.players.slice(0, 500) : (Array.isArray(previous?.players) ? previous.players : []) } as Prisma.InputJsonValue;
    if (current) {
      const updated = await prisma.project.updateMany({ where: { id: current.id, version: current.version }, data: { data, version: { increment: 1 } } });
      if (!updated.count) return Response.json({ error: "The catalogue changed. Reload and retry." }, { status: 409 });
    } else await prisma.project.create({ data: { ...where, data } });
    const syncError = await syncLiveTraining(user.ssoSubject);
    return Response.json({ ok: true, syncError, ...data as { seasons: string[]; teams: string[] } });
  } catch (error) { return handleApiError(error); }
}
