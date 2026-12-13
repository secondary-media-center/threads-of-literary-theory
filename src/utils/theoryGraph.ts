import type {
  CanonicalWorkEntry,
  EraDefinition,
  EraId,
  ResolvedLineageEdge,
  Theorist,
  ThreadId,
} from '../types/theory';

export function sortTheoristsChronologically(theorists: Theorist[]): Theorist[] {
  return [...theorists].sort((a, b) => a.sortYear - b.sortYear || a.name.localeCompare(b.name));
}

export function filterTheorists(
  theorists: Theorist[],
  options: {
    threadId?: ThreadId | null;
    eraId?: EraId | null;
    query?: string;
  }
): Theorist[] {
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();

  return sortTheoristsChronologically(theorists).filter((t) => {
    if (options.threadId && !t.threads.includes(options.threadId)) {
      return false;
    }
    if (options.eraId && t.eraId !== options.eraId) {
      return false;
    }
    if (normalizedQuery) {
      const searchable = [
        t.name,
        t.movement,
        t.origin,
        t.lifespan,
        t.coreQuestion,
        t.philosophicalFoundation,
        t.literaryTheory,
        ...t.concepts.map((c) => `${c.term} ${c.gloss}`),
        ...t.majorWorks.map((w) => `${w.title} ${w.year} ${w.significance}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });
}

export function buildAllLineageEdges(theorists: Theorist[]): ResolvedLineageEdge[] {
  const byId = new Map(theorists.map((t) => [t.id, t]));
  const edges: ResolvedLineageEdge[] = [];

  for (const target of theorists) {
    for (const inf of target.influences) {
      const source = byId.get(inf.fromId);
      if (!source) continue;
      const sharedThreads = target.threads.filter((th) => source.threads.includes(th));
      edges.push({
        sourceId: source.id,
        sourceName: source.name,
        targetId: target.id,
        targetName: target.name,
        relation: inf.relation,
        note: inf.note,
        sharedThreads: sharedThreads.length > 0 ? sharedThreads : [target.threads[0]],
      });
    }
  }
  return edges;
}

export function getDirectConnections(
  theorists: Theorist[],
  theoristId: string
): {
  ancestors: ResolvedLineageEdge[];
  descendants: ResolvedLineageEdge[];
} {
  const allEdges = buildAllLineageEdges(theorists);
  return {
    ancestors: allEdges.filter((e) => e.targetId === theoristId),
    descendants: allEdges.filter((e) => e.sourceId === theoristId),
  };
}

export function getFullLineageReach(
  theorists: Theorist[],
  theoristId: string
): {
  upstreamIds: Set<string>;
  downstreamIds: Set<string>;
} {
  const allEdges = buildAllLineageEdges(theorists);

  const upstreamIds = new Set<string>();
  const upQueue = [theoristId];
  while (upQueue.length > 0) {
    const curr = upQueue.shift()!;
    for (const edge of allEdges) {
      if (edge.targetId === curr && !upstreamIds.has(edge.sourceId)) {
        upstreamIds.add(edge.sourceId);
        upQueue.push(edge.sourceId);
      }
    }
  }

  const downstreamIds = new Set<string>();
  const downQueue = [theoristId];
  while (downQueue.length > 0) {
    const curr = downQueue.shift()!;
    for (const edge of allEdges) {
      if (edge.sourceId === curr && !downstreamIds.has(edge.targetId)) {
        downstreamIds.add(edge.targetId);
        downQueue.push(edge.targetId);
      }
    }
  }

  return { upstreamIds, downstreamIds };
}

export function extractCanonicalWorks(
  theorists: Theorist[],
  eras: EraDefinition[],
  options?: {
    threadId?: ThreadId | null;
    eraId?: EraId | null;
    query?: string;
  }
): CanonicalWorkEntry[] {
  const eraNameMap = new Map(eras.map((e) => [e.id, e.name]));
  const q = (options?.query ?? '').trim().toLowerCase();

  const works: CanonicalWorkEntry[] = [];
  for (const t of theorists) {
    if (options?.threadId && !t.threads.includes(options.threadId)) continue;
    if (options?.eraId && t.eraId !== options.eraId) continue;

    for (const w of t.majorWorks) {
      if (q) {
        const hay = `${w.title} ${w.year} ${w.significance} ${t.name} ${t.movement}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      works.push({
        workTitle: w.title,
        year: w.year,
        sortYear: w.sortYear,
        significance: w.significance,
        theoristId: t.id,
        theoristName: t.name,
        eraId: t.eraId,
        eraName: eraNameMap.get(t.eraId) ?? t.eraId,
        threads: t.threads,
      });
    }
  }

  return works.sort((a, b) => a.sortYear - b.sortYear || a.workTitle.localeCompare(b.workTitle));
}

export function groupTheoristsByEra(
  theorists: Theorist[],
  eras: EraDefinition[]
): Array<{ era: EraDefinition; items: Theorist[] }> {
  const sorted = sortTheoristsChronologically(theorists);
  return eras
    .map((era) => ({
      era,
      items: sorted.filter((t) => t.eraId === era.id),
    }))
    .filter((group) => group.items.length > 0);
}

export function validateLineageIntegrity(theorists: Theorist[]): string[] {
  const idSet = new Set(theorists.map((t) => t.id));
  const errors: string[] = [];

  for (const t of theorists) {
    if (t.majorWorks.length === 0) {
      errors.push(`${t.id} has no majorWorks`);
    }
    for (const inf of t.influences) {
      if (!idSet.has(inf.fromId)) {
        errors.push(`${t.id} references unknown influence ${inf.fromId}`);
      }
      if (inf.fromId === t.id) {
        errors.push(`${t.id} references itself`);
      }
    }
  }
  return errors;
}

export interface TheoristComparison {
  first: Theorist;
  second: Theorist;
  sharedThreads: ThreadId[];
  onlyFirstThreads: ThreadId[];
  onlySecondThreads: ThreadId[];
  directEdges: ResolvedLineageEdge[];
  yearDelta: number;
}

export function compareTheorists(
  theorists: Theorist[],
  firstId: string,
  secondId: string
): TheoristComparison | null {
  const first = theorists.find((t) => t.id === firstId);
  const second = theorists.find((t) => t.id === secondId);
  if (!first || !second || first.id === second.id) return null;

  const allEdges = buildAllLineageEdges(theorists);
  const directEdges = allEdges.filter(
    (e) =>
      (e.sourceId === first.id && e.targetId === second.id) ||
      (e.sourceId === second.id && e.targetId === first.id)
  );

  const sharedThreads = first.threads.filter((th) => second.threads.includes(th));
  const onlyFirstThreads = first.threads.filter((th) => !second.threads.includes(th));
  const onlySecondThreads = second.threads.filter((th) => !first.threads.includes(th));

  return {
    first,
    second,
    sharedThreads,
    onlyFirstThreads,
    onlySecondThreads,
    directEdges,
    yearDelta: Math.abs(second.sortYear - first.sortYear),
  };
}

export function getSuggestedInterlocutors(
  theorists: Theorist[],
  theoristId: string,
  limit = 4
): Theorist[] {
  const target = theorists.find((t) => t.id === theoristId);
  if (!target) return [];

  const { ancestors, descendants } = getDirectConnections(theorists, theoristId);
  const priorityIds = new Set<string>([
    ...ancestors.map((e) => e.sourceId),
    ...descendants.map((e) => e.targetId),
  ]);

  const prioritized = theorists.filter((t) => priorityIds.has(t.id));
  if (prioritized.length >= limit) {
    return prioritized.slice(0, limit);
  }

  // Fill remaining slots with thinkers sharing conceptual threads
  const extras = theorists.filter(
    (t) =>
      t.id !== theoristId &&
      !priorityIds.has(t.id) &&
      t.threads.some((th) => target.threads.includes(th))
  );

  return [...prioritized, ...extras].slice(0, limit);
}

