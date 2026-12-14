export function reconcileTrainingSeasons(input: {
  current: string[];
  requested: string[];
  archived: string[];
  aliases: Record<string, string>;
  renames: Array<{ from: string; to: string }>;
  restore: string[];
}) {
  if (input.restore.length > 200 || input.restore.some((name) => typeof name !== "string" || !input.requested.includes(name) || !input.archived.includes(name))) throw new Error("Invalid season restoration request. Reload and retry.");
  if (input.renames.some((r) => !input.current.includes(r.from) || (r.from !== r.to && input.current.includes(r.to)))) throw new Error("The seasons changed or already exist; reload and retry.");
  const renameMap = new Map(input.renames.map((r) => [r.from, r.to]));
  const archivedSeasons = input.archived.filter((name) => !input.restore.includes(name));
  const isArchived = (name: string) => {
    const visited = new Set<string>();
    while (input.aliases[name] && !visited.has(name)) { visited.add(name); name = input.aliases[name]; }
    return archivedSeasons.includes(name);
  };
  const seasons = [...new Set([...input.current.map((name) => renameMap.get(name) ?? name), ...input.requested.map((name) => renameMap.get(name.trim()) ?? name.trim())])];
  if (seasons.some(isArchived)) throw new Error("A removed season requires an explicit restoration before synchronization.");
  const aliases = { ...input.aliases };
  for (const [oldName, target] of Object.entries(aliases)) aliases[oldName] = renameMap.get(target) ?? target;
  for (const rename of input.renames) if (rename.from !== rename.to) aliases[rename.from] = rename.to;
  return { seasons, archivedSeasons, aliases, renameMap };
}
