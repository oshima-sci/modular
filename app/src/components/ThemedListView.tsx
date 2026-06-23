import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { GraphData, Node } from "@/types/graph";
import type { Theme } from "@/hooks/useLibrary";

interface ThemedListViewProps {
  graphData: GraphData | null;
  themes: Theme[];
  selectedNode: Node | null;
  onNodeSelect: (node: Node | null) => void;
}

// Themes group claims (clustered by embedding, titled by an LLM). Each theme is
// a collapsible section listing its claims; selecting one drives the same
// selectedNode the graph uses, so the detail panel stays in sync.
export function ThemedListView({ graphData, themes, selectedNode, onNodeSelect }: ThemedListViewProps) {
  // Map every claim id (including ids merged into a node) → its node.
  const nodeById = useMemo(() => {
    const m = new Map<string, Node>();
    for (const n of graphData?.nodes ?? []) {
      m.set(String(n.id), n);
      for (const mid of n.mergedNodeIds ?? []) m.set(String(mid), n);
    }
    return m;
  }, [graphData]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(themes.slice(0, 1).map((t) => t.id)));

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="h-full overflow-y-auto px-4 pb-12 pt-14">
      <div className="px-1 pb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {themes.length} themes
      </div>
      <div className="flex flex-col gap-2">
        {themes.map((theme) => {
          const isOpen = expanded.has(theme.id);
          // De-dupe claims that merged into the same node
          const seen = new Set<string>();
          const claimNodes: Node[] = [];
          for (const cid of theme.claim_ids) {
            const node = nodeById.get(String(cid));
            if (node && !seen.has(String(node.id))) {
              seen.add(String(node.id));
              claimNodes.push(node);
            }
          }
          return (
            <div key={theme.id} className="rounded-lg border border-border">
              <button
                type="button"
                onClick={() => toggle(theme.id)}
                className="flex w-full items-start gap-2 p-3 text-left hover:bg-accent/30"
                aria-expanded={isOpen}
              >
                <ChevronRight
                  className={`mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                    isOpen ? "rotate-90" : ""
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">{theme.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{claimNodes.length}</span>
                  </div>
                  {theme.description && (
                    <p className="mt-1 text-xs leading-snug text-muted-foreground">{theme.description}</p>
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="flex flex-col gap-1.5 border-t border-border p-2">
                  {claimNodes.map((n) => {
                    const isSelected = selectedNode?.id === n.id;
                    return (
                      <button
                        key={String(n.id)}
                        type="button"
                        onClick={() => onNodeSelect(isSelected ? null : n)}
                        className={`flex w-full items-start gap-2 rounded-md p-2 text-left text-sm transition-colors ${
                          isSelected ? "bg-accent/60" : "hover:bg-accent/30"
                        }`}
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                        <span className="min-w-0 leading-snug text-foreground">{n.displayText}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
