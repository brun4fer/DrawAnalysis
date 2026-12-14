/** Return an updated project only when its saved training session uses a renamed season. */
export function renameTrainingProjectSeason(data: unknown, renames: ReadonlyMap<string, string>): Record<string, unknown> | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const original = data as Record<string, unknown>;
  const session = original.trainingSession;
  if (!session || typeof session !== "object" || Array.isArray(session)) return null;
  const record = session as Record<string, unknown>;
  const replacement = typeof record.season === "string" ? renames.get(record.season) : undefined;
  return replacement ? { ...original, trainingSession: { ...record, season: replacement } } : null;
}
