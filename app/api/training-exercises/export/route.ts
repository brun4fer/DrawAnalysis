import { timingSafeEqual } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SETTINGS_PROJECT_PREFIX } from "@/lib/settings";
import { renameTrainingProjectSeason } from "@/lib/training-season-rename";
import { trainingExerciseToSvg } from "@/lib/training-exercise-svg";
import type { AnalysisSlide, TrainingExerciseSlideContent, TrainingSessionDetails, TrainingRosterPlayer } from "@/types/slide";

const equals = (a: string, b: string) => Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

type TrainingPlanRequest = {
  action?: "list" | "project" | "update-players" | "catalog";
  seasons?: string[];
  seasonRenames?: Array<{ from: string; to: string }>;
  additions?: TrainingRosterPlayer[];
  updates?: Array<{ id: string; expected: { name: string; number: string; position: string; photo: string; active?: boolean }; value: { name: string; number: string; position: string; photo: string; active?: boolean } }>;
  username?: string;
  ssoSubject?: string;
  workspaceName?: string;
  projectId?: string;
  session?: TrainingSessionDetails;
};

type TrainingExercisesProject = {
  id: string;
  name: string;
  data: unknown;
  updatedAt: Date;
};

function sessionFrom(project: TrainingExercisesProject) {
  return (project.data as { trainingSession?: TrainingSessionDetails }).trainingSession;
}

function validSession(session?: TrainingSessionDetails): session is TrainingSessionDetails {
  return Boolean(session?.date && session.season && session.microcycle && session.trainingUnit);
}

function planFrom(project: TrainingExercisesProject, roster: TrainingRosterPlayer[] = []) {
  const data = project.data as { slides?: AnalysisSlide[] };
  const exercises = (data.slides ?? [])
    .filter((slide): slide is AnalysisSlide & { content: TrainingExerciseSlideContent } => slide.content.kind === "training-exercise")
    .slice(0, 40)
    .map((slide, index) => {
      const content = slide.content;
      return {
        number: index + 1,
        // The name shown in the plan is the name given to the exercise slide.
        name: slide.name || content.title || `Exercise ${index + 1}`,
        description: content.description || "",
        diagramSvg: trainingExerciseToSvg(content),
      };
    });

  const session = sessionFrom(project);
  const drawn = new Set((data.slides ?? []).flatMap((slide) => slide.content.kind === "training-exercise" ? slide.content.objects.flatMap((object) => object.type === "player" && object.playerId ? [object.playerId] : []) : []));
  const selectedIds = session?.participantIds ?? [...drawn];
  const players = roster.filter((player) => player.team === session?.team && (!player.archived || selectedIds.includes(player.id)));
  const hasRoster = players.length > 0 || session?.participantIds !== undefined || drawn.size > 0;
  return { id: project.id, name: project.name, session, exercises, ...(hasRoster ? { players, participantIds: selectedIds } : {}) };

}

export async function POST(request: Request) {
  const secret = process.env.TRAINING_PLAN_SYNC_SECRET;
  const authorization = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!secret || !equals(secret, authorization)) return Response.json({ error: "Unauthorized training plan request." }, { status: 401 });
  const body = await request.json() as TrainingPlanRequest;
  if (!body.username) return Response.json({ error: "Training account details are required." }, { status: 400 });

  const projects = await prisma.project.findMany({
    // Training Exercises and Live Training have independent workspace records.
    // Their shared boundary is the authenticated account, not the workspace label.
    where: { productVariant: "training-exercises", createdBy: body.ssoSubject ? { ssoSubject: body.ssoSubject } : { username: body.username } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, data: true, updatedAt: true },
  }) as TrainingExercisesProject[];

  const catalogProject = projects.find((project) => project.name.startsWith(`${SETTINGS_PROJECT_PREFIX}training-catalog:`));
  const catalog = catalogProject?.data as { players?: TrainingRosterPlayer[]; seasons?: string[]; seasonAliases?: Record<string, string> } | undefined;
  const roster = Array.isArray(catalog?.players) ? catalog.players : [];
  if (body.action === "catalog") {
    if (!body.ssoSubject) return Response.json({ error: "A linked All-in-One account is required." }, { status: 403 });
    return Response.json({ players: roster, seasons: Array.isArray(catalog?.seasons) ? catalog.seasons : [], teams: Array.isArray((catalog as { teams?: unknown })?.teams) ? (catalog as { teams: string[] }).teams : [] });
  }
  if (body.action === "update-players") {
    if (!body.ssoSubject || !catalogProject || !Array.isArray(body.updates) || body.updates.length > 500) return Response.json({ error: "A linked All-in-One account is required." }, { status: 403 });
    const updates = body.updates;
    if (new Set(updates.map((item) => item.id)).size !== updates.length) return Response.json({ error: "Duplicate player update." }, { status: 400 });
    const next = [...roster];
    const fields = (p: TrainingRosterPlayer) => ({ name: p.name, number: p.number || "", position: p.position || "", photo: p.photo || "", active: !p.archived });
    for (const change of updates) {
      const index = next.findIndex((player) => player.id === change.id);
      if (index < 0 || !change.expected || !change.value || JSON.stringify(fields(next[index])) !== JSON.stringify(change.expected)) return Response.json({ error: "The player changed; reload and retry." }, { status: 409 });
      const v = change.value;
      if (typeof v.name !== "string" || !v.name.trim() || v.name.length > 120 || typeof v.number !== "string" || (v.number !== "" && (!/^\d+$/.test(v.number) || Number(v.number) > 999)) || typeof v.position !== "string" || v.position.length > 100 || typeof v.photo !== "string" || v.photo.length > 150000 || (v.photo !== "" && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v.photo))) return Response.json({ error: "Invalid player details." }, { status: 400 });
      if (next.some((player, i) => i !== index && !player.archived && player.team === next[index].team && player.name.trim().toLocaleLowerCase() === v.name.trim().toLocaleLowerCase())) return Response.json({ error: "A player with this name already exists." }, { status: 409 });
      if (v.active !== undefined && typeof v.active !== "boolean") return Response.json({ error: "Invalid player availability." }, { status: 400 });
      next[index] = { ...next[index], name: v.name.trim(), number: v.number, position: v.position, photo: v.photo, archived: v.active === false };
    }
    const additions = body.additions ?? [];
    if (!Array.isArray(additions) || additions.length > 500) return Response.json({ error: "Invalid players." }, { status: 400 });
    for (const p of additions) {
      if (!p || typeof p.id !== "string" || !/^live-[a-zA-Z0-9_-]+$/.test(p.id) || typeof p.team !== "string" || !p.team.trim() || p.team.length > 100 || typeof p.name !== "string" || !p.name.trim() || p.name.length > 120 || typeof p.number !== "string" || (p.number && (!/^\d+$/.test(p.number) || Number(p.number) > 999)) || typeof p.position !== "string" || p.position.length > 100 || typeof p.photo !== "string" || p.photo.length > 150000 || (p.photo && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo))) return Response.json({ error: "Invalid player." }, { status: 400 });
      const existing = next.find((item) => item.id === p.id);
      if (existing) { if (JSON.stringify(fields(existing)) !== JSON.stringify(fields(p)) || existing.team !== p.team) return Response.json({ error: "Player already exists with different details." }, { status: 409 }); continue; }
      if (next.some((item) => !item.archived && item.team === p.team && item.name.trim().toLocaleLowerCase() === p.name.trim().toLocaleLowerCase())) return Response.json({ error: `Player ${p.name} already exists in Training Exercises; confirm the association first.` }, { status: 409 });
      next.push(p);
    }
    const requestedSeasons = body.seasons ?? [];
    if (!Array.isArray(requestedSeasons) || requestedSeasons.length > 200 || requestedSeasons.some((season) => typeof season !== "string" || !season.trim() || season.length > 100)) return Response.json({ error: "Invalid seasons." }, { status: 400 });
    const renames = body.seasonRenames ?? [];
    if (!Array.isArray(renames) || renames.length > 200 || renames.some((r) => !r || typeof r.from !== "string" || typeof r.to !== "string" || !r.from.trim() || !r.to.trim() || r.from.length > 100 || r.to.length > 100) || new Set(renames.map((r) => r.from)).size !== renames.length || new Set(renames.map((r) => r.to)).size !== renames.length) return Response.json({ error: "Invalid season changes." }, { status: 400 });
    const oldSeasons = Array.isArray(catalog?.seasons) ? catalog.seasons : [];
    if (renames.some((r) => !oldSeasons.includes(r.from) || (r.from !== r.to && oldSeasons.includes(r.to)))) return Response.json({ error: "The seasons changed or already exist; reload and retry." }, { status: 409 });
    const renameMap = new Map(renames.map((r) => [r.from, r.to]));
    const seasons = [...new Set([...oldSeasons.map((name) => renameMap.get(name) ?? name), ...requestedSeasons.map((season) => renameMap.get(season.trim()) ?? season.trim())])];
    const aliases: Record<string, string> = { ...(catalog?.seasonAliases ?? {}) };
    for (const [oldName, target] of Object.entries(aliases)) aliases[oldName] = renameMap.get(target) ?? target;
    for (const rename of renames) if (rename.from !== rename.to) aliases[rename.from] = rename.to;
    const data = { ...(catalogProject.data as Record<string, unknown>), players: next, seasons, seasonAliases: aliases } as unknown as Prisma.InputJsonValue;
    try {
      await prisma.$transaction(async (tx) => {
        const result = await tx.project.updateMany({ where: { id: catalogProject.id, updatedAt: catalogProject.updatedAt }, data: { data, version: { increment: 1 } } });
        if (!result.count) throw new Error("The catalogue changed; reload and retry.");
        for (const project of projects) {
          if (project.id === catalogProject.id) continue;
          const renamedProject = renameTrainingProjectSeason(project.data, renameMap);
          if (!renamedProject) continue;
          const updated = await tx.project.updateMany({ where: { id: project.id, updatedAt: project.updatedAt }, data: { data: renamedProject as Prisma.InputJsonValue, version: { increment: 1 } } });
          if (!updated.count) throw new Error("A training project changed; reload and retry.");
        }
      }, { timeout: 20000 });
    } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not update the catalogue." }, { status: 409 }); }
    return Response.json({ ok: true });
  }
  if (body.action === "list") {
    const plans = projects
      .map((project) => ({ project, session: sessionFrom(project) }))
      .filter((entry): entry is { project: TrainingExercisesProject; session: TrainingSessionDetails } => validSession(entry.session))
      .map(({ project, session }) => ({
        id: project.id,
        name: project.name,
        session,
        updatedAt: project.updatedAt.toISOString(),
        exerciseCount: planFrom(project).exercises.length,
      }));
    return Response.json({ plans });
  }

  if (body.action === "project") {
    const project = projects.find((candidate) => candidate.id === body.projectId);
    if (!project) return Response.json({ error: "Training Exercises project not found." }, { status: 404 });
    if (!validSession(sessionFrom(project))) return Response.json({ error: "This project is missing its training session details." }, { status: 422 });
    return Response.json({ plan: { ...planFrom(project, roster), seasons: Array.isArray(catalog?.seasons) ? catalog.seasons : [] } });
  }

  const session = body.session;
  if (!validSession(session)) return Response.json({ error: "Training session details are required." }, { status: 400 });
  const matches = projects.filter((project) => {
    const trainingSession = sessionFrom(project);
    return trainingSession?.date === session.date && trainingSession.season === session.season && trainingSession.microcycle === session.microcycle && trainingSession.trainingUnit === session.trainingUnit;
  });
  if (matches.length > 1) return Response.json({ error: "Multiple training plans have the same date, season, microcycle and unit. Select the intended project explicitly." }, { status: 409 });
  return Response.json({ plan: matches[0] ? planFrom(matches[0], roster) : null });
}
