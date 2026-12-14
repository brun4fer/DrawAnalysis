import type { TrainingRosterPlayer } from "@/types/slide";

export type TrainingDeleteKind = "player" | "season" | "team";
export type TrainingDeleteRequest = { operationId: string; kind: TrainingDeleteKind; id: string; deleteAssociated: boolean };
type Catalog = { players?: TrainingRosterPlayer[]; seasons?: string[]; teams?: string[]; archivedSeasons?: string[]; archivedTeams?: string[]; completedDeletionIds?: string[]; seasonAliases?: Record<string, string>; favorites?: Array<Record<string, unknown>>; [key: string]: unknown };
type Project = { id: string; data: unknown };
type ProjectChange = { id: string; action: "delete" } | { id: string; action: "update"; data: Record<string, unknown> };

export function planTrainingDeletion(catalog: Catalog, projects: Project[], request: TrainingDeleteRequest) {
  const done = Array.isArray(catalog.completedDeletionIds) ? catalog.completedDeletionIds : [];
  if (done.includes(request.operationId)) return { catalog, changes: [] as ProjectChange[], alreadyDone: true };
  const players = Array.isArray(catalog.players) ? catalog.players : [];
  const seasons = Array.isArray(catalog.seasons) ? catalog.seasons : [];
  const teams = Array.isArray(catalog.teams) ? catalog.teams : [];
  if (request.kind === "player" && !players.some((p) => p.id === request.id)) throw new Error("Player not found in Training Exercises.");
  if (request.kind === "season" && !seasons.includes(request.id)) throw new Error("Season not found in Training Exercises.");
  if (request.kind === "team" && !teams.includes(request.id)) throw new Error("Team not found in Training Exercises.");
  const result: Catalog = { ...catalog, completedDeletionIds: [...done, request.operationId] };
  const removedPlayerIds = new Set(request.deleteAssociated ? request.kind === "player" ? [request.id] : request.kind === "team" ? players.filter((player) => player.team === request.id).map((player) => player.id) : [] : []);
  if (request.kind === "player") result.players = request.deleteAssociated ? players.filter((p) => p.id !== request.id) : players.map((p) => p.id === request.id ? { ...p, archived: true } : p);
  if (request.kind === "season") { result.seasons = seasons.filter((name) => name !== request.id); result.archivedSeasons = [...new Set([...(catalog.archivedSeasons ?? []), request.id])]; }
  if (request.kind === "team") { result.teams = teams.filter((name) => name !== request.id); result.archivedTeams = [...new Set([...(catalog.archivedTeams ?? []), request.id])]; if (request.deleteAssociated) result.players = players.filter((p) => p.team !== request.id); }
  if (removedPlayerIds.size && Array.isArray(catalog.favorites)) result.favorites = catalog.favorites.filter((item) => typeof item?.playerId !== "string" || !removedPlayerIds.has(item.playerId));
  const changes: ProjectChange[] = [];
  const canonicalSeason = (value: unknown) => { if (typeof value !== "string") return value; const visited = new Set<string>(); let current = value; while (catalog.seasonAliases?.[current] && !visited.has(current)) { visited.add(current); current = catalog.seasonAliases[current]; } return current; };
  if (request.deleteAssociated) for (const project of projects) {
    if (!project.data || typeof project.data !== "object" || Array.isArray(project.data)) continue;
    const data = project.data as Record<string, unknown>;
    const session = data.trainingSession && typeof data.trainingSession === "object" && !Array.isArray(data.trainingSession) ? data.trainingSession as Record<string, unknown> : null;
    if ((request.kind === "season" && canonicalSeason(session?.season) === request.id) || (request.kind === "team" && session?.team === request.id)) { changes.push({ id: project.id, action: "delete" }); continue; }
    if (!removedPlayerIds.size) continue;
    let changed = false;
    let updatedSession = session;
    if (session && Array.isArray(session.participantIds) && session.participantIds.some((id) => removedPlayerIds.has(id))) { updatedSession = { ...session, participantIds: session.participantIds.filter((id) => !removedPlayerIds.has(id)) }; changed = true; }
    const slides = Array.isArray(data.slides) ? data.slides.map((slide: unknown) => {
      if (!slide || typeof slide !== "object" || Array.isArray(slide)) return slide;
      const item = slide as Record<string, unknown>;
      if (!item.content || typeof item.content !== "object" || Array.isArray(item.content)) return slide;
      const content = item.content as Record<string, unknown>;
      if (content.kind !== "training-exercise" || !Array.isArray(content.objects)) return slide;
      const objects = content.objects.filter((object: unknown) => !(object && typeof object === "object" && typeof (object as Record<string, unknown>).playerId === "string" && removedPlayerIds.has((object as Record<string, unknown>).playerId as string)));
      if (objects.length === content.objects.length) return slide;
      changed = true;
      const updatedContent: Record<string, unknown> = { ...content, objects }; delete updatedContent.selectedObjectId;
      return { ...item, content: updatedContent };
    }) : data.slides;
    if (changed) changes.push({ id: project.id, action: "update", data: { ...data, ...(updatedSession ? { trainingSession: updatedSession } : {}), ...(Array.isArray(data.slides) ? { slides } : {}) } });
  }
  return { catalog: result, changes, alreadyDone: false };
}
