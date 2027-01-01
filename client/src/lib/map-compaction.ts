import type { ArithmeticNode } from "@/data/arithmetic-map-data";

/**
 * Returns all descendant node IDs whose `requires` chain descends from `rootId`,
 * stopping before mastery nodes or other distinct container units.
 */
export function getDescendantNodeIds(nodes: ArithmeticNode[], rootId: string): string[] {
  const result: string[] = [];
  const visited = new Set<string>([rootId]);
  const queue: string[] = [rootId];

  while (queue.length > 0) {
    const curId = queue.shift()!;
    for (const candidate of nodes) {
      if (visited.has(candidate.id)) continue;
      if (candidate.id.endsWith("mastery")) continue;
      if (!Array.isArray(candidate.requires) || !candidate.requires.includes(curId)) continue;
      // Do not cascade into a completely different unit container
      if (candidate.behavior === "container") continue;
      visited.add(candidate.id);
      result.push(candidate.id);
      queue.push(candidate.id);
    }
  }

  return result;
}

/**
 * Walks up `requires` from `nodeId` and returns parent `container` node ID(s)
 * so unhiding a child topic automatically restores its enclosing unit.
 */
export function getAncestorContainerIds(nodes: ArithmeticNode[], nodeId: string): string[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const result: string[] = [];
  const visited = new Set<string>([nodeId]);
  const queue: string[] = [nodeId];

  while (queue.length > 0) {
    const curId = queue.shift()!;
    const cur = byId.get(curId);
    if (!cur || !Array.isArray(cur.requires)) continue;
    for (const reqId of cur.requires) {
      if (visited.has(reqId)) continue;
      visited.add(reqId);
      const parent = byId.get(reqId);
      if (!parent) continue;
      if (parent.behavior === "container") {
        result.push(parent.id);
        continue;
      }
      queue.push(reqId);
    }
  }

  return result;
}

/**
 * Compacts a skill tree after removing `hiddenNodeIds`:
 * 1. Filters out hidden nodes (never hides `mastery` nodes).
 * 2. Transitive edge bridging: if A -> B -> C and B is hidden, creates A -> C.
 * 3. Vertical compaction: collapses completely empty rows (`level` -> dense index).
 * 4. Horizontal re-centering: only re-centers rows that actually lost node(s),
 *    preserving original symmetry on untouched rows.
 */
export function compactMapNodesForView(
  nodes: ArithmeticNode[],
  hiddenNodeIds: string[]
): { visibleNodes: ArithmeticNode[]; hiddenCount: number } {
  if (!Array.isArray(hiddenNodeIds) || hiddenNodeIds.length === 0) {
    return { visibleNodes: nodes, hiddenCount: 0 };
  }

  const hiddenSet = new Set(hiddenNodeIds.filter((id) => !id.endsWith("mastery")));
  if (hiddenSet.size === 0) {
    return { visibleNodes: nodes, hiddenCount: 0 };
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rawVisible = nodes.filter((n) => !hiddenSet.has(n.id));

  if (rawVisible.length === nodes.length) {
    return { visibleNodes: nodes, hiddenCount: 0 };
  }

  const visibleSet = new Set(rawVisible.map((n) => n.id));

  // Detect coordinate scale: AlanMath maps use xOffset in [-100, +100] (gaps ~40-65 units),
  // while small-unit synthetic trees might use [-3, +3].
  const maxAbsX = Math.max(0, ...nodes.map((n) => Math.abs(n.xOffset || 0)));
  const isLargeScale = maxAbsX > 10;
  const minGap = isLargeScale ? 44 : 1.4;
  const maxGap = isLargeScale ? 68 : 2.4;
  const maxCenterClamp = isLargeScale ? 85 : 3;
  const maxOuterEdge = isLargeScale ? 92 : 4;

  // Count original nodes per level (excluding mastery)
  const originalCountByLevel = new Map<number, number>();
  const originalGapByLevel = new Map<number, number>();
  const origByLevel = new Map<number, ArithmeticNode[]>();
  const allPositiveGaps: number[] = [];
  for (const n of nodes) {
    originalCountByLevel.set(n.level, (originalCountByLevel.get(n.level) || 0) + 1);
    const list = origByLevel.get(n.level) || [];
    list.push(n);
    origByLevel.set(n.level, list);
  }
  origByLevel.forEach((list, lvl) => {
    if (list.length >= 2) {
      const sortedX = list.map((n) => n.xOffset || 0).sort((a, b) => a - b);
      let totalGap = 0;
      let countGap = 0;
      for (let i = 1; i < sortedX.length; i++) {
        const g = sortedX[i] - sortedX[i - 1];
        if (g > 0) {
          totalGap += g;
          countGap += 1;
          allPositiveGaps.push(g);
        }
      }
      if (countGap > 0) {
        const avgGap = totalGap / countGap;
        originalGapByLevel.set(lvl, Math.min(maxGap, Math.max(minGap, avgGap)));
      }
    }
  });
  const sortedAllGaps = [...allPositiveGaps].sort((a, b) => a - b);
  const medianGap =
    sortedAllGaps.length > 0
      ? sortedAllGaps[Math.floor(sortedAllGaps.length / 2)]
      : isLargeScale
        ? 50
        : 1.8;
  const defaultStep = Math.min(maxGap, Math.max(minGap, medianGap));

  // 1. Transitive edge bridging
  const bridgedRequires = new Map<string, string[]>();
  for (const node of rawVisible) {
    const newReqs = new Set<string>();
    const visited = new Set<string>([node.id]);
    const queue = Array.isArray(node.requires) ? [...node.requires] : [];

    while (queue.length > 0) {
      const reqId = queue.shift()!;
      if (visited.has(reqId)) continue;
      visited.add(reqId);

      if (visibleSet.has(reqId)) {
        newReqs.add(reqId);
        // Stop traversing past a visible ancestor so we don't draw redundant skip edges
        continue;
      }

      const hiddenNode = byId.get(reqId);
      if (hiddenNode && Array.isArray(hiddenNode.requires)) {
        for (const up of hiddenNode.requires) {
          if (!visited.has(up)) queue.push(up);
        }
      }
    }

    bridgedRequires.set(node.id, Array.from(newReqs));
  }

  // 2. Vertical compaction (collapse fully empty levels)
  const distinctLevels = Array.from(new Set(rawVisible.map((n) => n.level))).sort((a, b) => a - b);
  const levelMap = new Map<number, number>();
  distinctLevels.forEach((lvl, idx) => levelMap.set(lvl, idx));

  // 3. Horizontal re-centering (top to bottom)
  const visibleByOrigLevel = new Map<number, ArithmeticNode[]>();
  for (const n of rawVisible) {
    const list = visibleByOrigLevel.get(n.level) || [];
    list.push(n);
    visibleByOrigLevel.set(n.level, list);
  }

  const compactedXById = new Map<string, number>();

  for (const origLevel of distinctLevels) {
    const rowNodes = (visibleByOrigLevel.get(origLevel) || []).sort(
      (a, b) => (a.xOffset || 0) - (b.xOffset || 0)
    );
    const origCount = originalCountByLevel.get(origLevel) || rowNodes.length;
    const lostNodes = rowNodes.length < origCount;

    if (!lostNodes) {
      for (const n of rowNodes) {
        compactedXById.set(n.id, n.xOffset || 0);
      }
      continue;
    }

    // Compute mean parent X offset for this row
    const parentXs: number[] = [];
    for (const n of rowNodes) {
      const reqs = bridgedRequires.get(n.id) || [];
      for (const pid of reqs) {
        const px = compactedXById.get(pid);
        if (px !== undefined) parentXs.push(px);
      }
    }
    const rawCenter =
      parentXs.length > 0 ? parentXs.reduce((s, v) => s + v, 0) / parentXs.length : 0;

    if (rowNodes.length === 1) {
      const clampedCenter = Math.max(-maxCenterClamp, Math.min(maxCenterClamp, rawCenter));
      compactedXById.set(rowNodes[0].id, Number(clampedCenter.toFixed(2)));
    } else {
      let step = originalGapByLevel.get(origLevel) ?? defaultStep;
      const maxSpan = maxOuterEdge * 2;
      if ((rowNodes.length - 1) * step > maxSpan) {
        step = maxSpan / (rowNodes.length - 1);
      }
      const halfSpan = ((rowNodes.length - 1) * step) / 2;
      const minAllowedCenter = -maxOuterEdge + halfSpan;
      const maxAllowedCenter = maxOuterEdge - halfSpan;
      const centerOffset =
        minAllowedCenter <= maxAllowedCenter
          ? Math.max(minAllowedCenter, Math.min(maxAllowedCenter, rawCenter))
          : 0;
      rowNodes.forEach((n, idx) => {
        const x = centerOffset + (idx - (rowNodes.length - 1) / 2) * step;
        compactedXById.set(n.id, Number(x.toFixed(2)));
      });
    }
  }

  const visibleNodes: ArithmeticNode[] = rawVisible.map((n) => ({
    ...n,
    level: levelMap.get(n.level) ?? n.level,
    xOffset: compactedXById.get(n.id) ?? n.xOffset ?? 0,
    requires: bridgedRequires.get(n.id) ?? [],
  }));

  return {
    visibleNodes,
    hiddenCount: nodes.length - visibleNodes.length,
  };
}
