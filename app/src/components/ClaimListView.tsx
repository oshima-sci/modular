import { useMemo } from "react";
import type { GraphData, Node, Link, Paper } from "@/types/graph";

interface ClaimListViewProps {
  graphData: GraphData | null;
  papersMap: Map<string, Paper>;
  selectedNode: Node | null;
  showObservations: boolean;
  onNodeSelect: (node: Node | null) => void;
}

const idOf = (ref: string | number | Node | undefined): string => {
  if (ref && typeof ref === "object") return String((ref as Node).id);
  return String(ref);
};

// Flat, scannable list of claims (and optionally observations). Selecting a row
// drives the same selectedNode the graph uses, so the detail panel stays in sync.
export function ClaimListView({
  graphData,
  papersMap,
  selectedNode,
  showObservations,
  onNodeSelect,
}: ClaimListViewProps) {
  const { nodes, degree, claimCount } = useMemo(() => {
    if (!graphData) return { nodes: [] as Node[], degree: new Map<string, number>(), claimCount: 0 };
    const deg = new Map<string, number>();
    for (const l of graphData.links as Link[]) {
      const s = idOf(l.source);
      const t = idOf(l.target);
      deg.set(s, (deg.get(s) || 0) + 1);
      deg.set(t, (deg.get(t) || 0) + 1);
    }
    const visible = graphData.nodes.filter(
      (n) => n.type === "claim" || (showObservations && n.type === "observation"),
    );
    // Claims first, then by connectivity (most-linked at top)
    visible.sort((a, b) => {
      if (a.type !== b.type) return a.type === "claim" ? -1 : 1;
      return (deg.get(String(b.id)) || 0) - (deg.get(String(a.id)) || 0);
    });
    return {
      nodes: visible,
      degree: deg,
      claimCount: graphData.nodes.filter((n) => n.type === "claim").length,
    };
  }, [graphData, showObservations]);

  if (!graphData) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="h-full overflow-y-auto px-4 pb-12 pt-14">
      <div className="px-1 pb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {claimCount} claims{showObservations ? ` · ${nodes.length - claimCount} observations` : ""}
      </div>
      <div className="flex flex-col gap-2">
        {nodes.map((n) => {
          const paper = n.paperIds?.[0] ? papersMap.get(n.paperIds[0]) : undefined;
          const isSelected = selectedNode?.id === n.id;
          return (
            <button
              key={String(n.id)}
              type="button"
              onClick={() => onNodeSelect(isSelected ? null : n)}
              className={`w-full rounded-lg border p-3 text-left transition-colors ${
                isSelected
                  ? "border-primary bg-accent/50"
                  : "border-border hover:bg-accent/30"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    n.type === "claim" ? "bg-orange-500" : "bg-sky-500"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-foreground">{n.displayText}</p>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                    {paper && (
                      <span className="truncate">{paper.title || paper.filename}</span>
                    )}
                    <span className="shrink-0">· {degree.get(String(n.id)) || 0} links</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
