import { useMemo } from "react";
import { FileText } from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { EvidenceDistributionBar } from "./ElementPanel/EvidenceDistributionBar";
import { getLinkEndpoints } from "@/lib/graph-utils";
import type { GraphData, Node } from "@/types/graph";
import type { Theme, LibraryPaper } from "@/hooks/useLibrary";

interface ThemedListViewProps {
  graphData: GraphData | null;
  themes: Theme[];
  papers: LibraryPaper[];
  selectedNode: Node | null;
  onNodeSelect: (node: Node | null) => void;
}

interface EvidenceItem {
  node: Node;
  linkType: string;
}

// Small type label (colored dot + word) — keeps cards neutral, not color-flooded
const TAG_STYLES: Record<string, { label: string; dot: string }> = {
  claim: { label: "Claim", dot: "bg-orange-500" },
  supports: { label: "Supports", dot: "bg-emerald-500" },
  contradicts: { label: "Contradicts", dot: "bg-red-500" },
  contextualizes: { label: "Context", dot: "bg-slate-400" },
  observation: { label: "Evidence", dot: "bg-cyan-500" },
};

function Tag({ kind }: { kind: string }) {
  const s = TAG_STYLES[kind] ?? { label: kind, dot: "bg-muted-foreground" };
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const countEvidence = (items: EvidenceItem[]) => ({
  supports: items.filter((e) => e.linkType === "supports").length,
  contradicts: items.filter((e) => e.linkType === "contradicts").length,
  contextualizes: items.filter((e) => e.linkType === "contextualizes").length,
  total: items.length,
});

// How contentious a theme is, aggregated from its claims contradicting each
// other and its claims being contradicted by evidence.
const CONTENTION_STYLES = {
  contested: { label: "Contested", cls: "bg-red-50 text-red-700 border-red-200", dot: "bg-red-500" },
  mixed: { label: "Some tension", cls: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  settled: { label: "Settled", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
} as const;
type ContentionTier = keyof typeof CONTENTION_STYLES;

function ContentionPill({ tier, title }: { tier: ContentionTier; title: string }) {
  const s = CONTENTION_STYLES[tier];
  return (
    <span
      title={title}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${s.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

// Theme-grouped view: each theme is a section of claim cards. Every claim card
// carries an evidence-landscape bar (supporting / contradicting / contextual)
// and an expandable list of the underlying observations.
export function ThemedListView({
  graphData,
  themes,
  papers,
  selectedNode,
  onNodeSelect,
}: ThemedListViewProps) {
  const paperLabel = useMemo(() => {
    const idx = new Map(papers.map((p, i) => [p.id, i]));
    return (node: Node): string => {
      const pid = node.paperIds?.[0];
      const i = pid != null ? idx.get(pid) : undefined;
      return i != null ? `P${i + 1}` : "";
    };
  }, [papers]);

  // claim node id (including merged ids) -> node; and claim -> its evidence observations
  const { nodeById, evidenceByClaim, contradictionPairs } = useMemo(() => {
    const byId = new Map<string, Node>();
    for (const n of graphData?.nodes ?? []) {
      byId.set(String(n.id), n);
      for (const mid of n.mergedNodeIds ?? []) byId.set(String(mid), n);
    }
    const ev = new Map<string, EvidenceItem[]>();
    const contradictionPairs: [string, string][] = [];
    for (const link of graphData?.links ?? []) {
      const { src, tgt } = getLinkEndpoints(link);
      const sNode = byId.get(String(src));
      const tNode = byId.get(String(tgt));
      if (!sNode || !tNode) continue;

      // claim ↔ claim contradictions (claims that disagree with each other)
      if (
        link.linkCategory === "claim_to_claim" &&
        (link.linkType === "contradiction" || link.linkType === "contradicts")
      ) {
        contradictionPairs.push([String(sNode.id), String(tNode.id)]);
        continue;
      }

      if (link.linkCategory !== "claim_to_observation") continue;
      let claimNode: Node | undefined;
      let obsNode: Node | undefined;
      if (sNode.type === "claim" && tNode.type === "observation") {
        claimNode = sNode;
        obsNode = tNode;
      } else if (tNode.type === "claim" && sNode.type === "observation") {
        claimNode = tNode;
        obsNode = sNode;
      } else continue;
      const key = String(claimNode.id);
      if (!ev.has(key)) ev.set(key, []);
      ev.get(key)!.push({ node: obsNode, linkType: String(link.linkType) });
    }
    return { nodeById: byId, evidenceByClaim: ev, contradictionPairs };
  }, [graphData]);

  return (
    <div className="h-full overflow-y-auto px-4 pb-12 pt-14">
      <p className="px-1 pb-2 text-sm text-muted-foreground">
        Found {themes.length} clusters of claims across this library.
      </p>

      <Accordion type="multiple" defaultValue={themes.map((t) => t.id)}>
        {themes.map((theme) => {
          // Resolve theme claims to nodes (dedupe merged duplicates)
          const seen = new Set<string>();
          const claimNodes: Node[] = [];
          for (const cid of theme.claim_ids) {
            const node = nodeById.get(String(cid));
            if (node && !seen.has(String(node.id))) {
              seen.add(String(node.id));
              claimNodes.push(node);
            }
          }
          const paperCount = new Set(claimNodes.flatMap((n) => n.paperIds ?? [])).size;

          // Contention: claims contradicting each other + claims contradicted by evidence
          const claimIdSet = new Set(claimNodes.map((n) => String(n.id)));
          const amongContradictions = contradictionPairs.filter(
            ([a, b]) => claimIdSet.has(a) && claimIdSet.has(b),
          ).length;
          const contradictedClaims = claimNodes.filter((n) =>
            (evidenceByClaim.get(String(n.id)) ?? []).some((e) => e.linkType === "contradicts"),
          ).length;
          const contention = amongContradictions + contradictedClaims;
          const ratio = contention / Math.max(claimNodes.length, 1);
          const tier: ContentionTier =
            contention === 0 ? "settled" : ratio >= 0.2 || amongContradictions >= 2 ? "contested" : "mixed";
          const pillTitle = `${amongContradictions} claim–claim contradiction${
            amongContradictions !== 1 ? "s" : ""
          } · ${contradictedClaims} claim${contradictedClaims !== 1 ? "s" : ""} contradicted by evidence`;

          return (
            <AccordionItem key={theme.id} value={theme.id} className="border-b-0">
              <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
                <span className="flex-1 pr-2 font-display tracking-tight">{theme.name}</span>
                <span className="ml-auto mr-2 flex shrink-0 items-center gap-2">
                  <ContentionPill tier={tier} title={pillTitle} />
                  <span className="flex items-center gap-2 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    <span>{claimNodes.length} claims</span>
                    <span className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {paperCount}
                    </span>
                  </span>
                </span>
              </AccordionTrigger>

              <AccordionContent className="space-y-2">
                {theme.description && (
                  <p className="text-sm text-muted-foreground">{theme.description}</p>
                )}

                <div className="space-y-3">
                  {claimNodes.map((node) => {
                    // dedupe evidence observations per claim
                    const raw = evidenceByClaim.get(String(node.id)) ?? [];
                    const evSeen = new Set<string>();
                    const evidence: EvidenceItem[] = [];
                    for (const e of raw) {
                      if (!evSeen.has(String(e.node.id))) {
                        evSeen.add(String(e.node.id));
                        evidence.push(e);
                      }
                    }
                    const counts = countEvidence(evidence);
                    const isSelected = selectedNode?.id === node.id;

                    const label = paperLabel(node);
                    return (
                      <div key={String(node.id)}>
                        <div
                          onClick={() => onNodeSelect(isSelected ? null : node)}
                          className={`cursor-pointer rounded-xl border bg-card p-3.5 shadow-[0_1px_2px_rgba(33,31,38,0.04)] transition-shadow hover:shadow-md ${
                            isSelected ? "border-foreground/30 ring-1 ring-foreground/15" : "border-border"
                          }`}
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <Tag kind="claim" />
                            {label && (
                              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {label}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-medium leading-snug text-foreground">
                            {node.displayText}
                          </p>
                          {counts.total > 0 && (
                            <div className="mt-2.5">
                              <EvidenceDistributionBar counts={counts} />
                            </div>
                          )}
                        </div>

                        {evidence.length > 0 ? (
                          <Accordion type="single" collapsible className="pl-3">
                            <AccordionItem value="evidence" className="border-b-0">
                              <AccordionTrigger className="py-1 text-xs text-muted-foreground hover:no-underline">
                                Evidence ({evidence.length})
                              </AccordionTrigger>
                              <AccordionContent className="space-y-1.5 pt-1">
                                {evidence.map((e) => (
                                  <div
                                    key={String(e.node.id)}
                                    onClick={() => onNodeSelect(e.node)}
                                    className="cursor-pointer rounded-lg border border-border bg-card p-2.5 transition-shadow hover:shadow-sm"
                                  >
                                    <div className="mb-1">
                                      <Tag kind={e.linkType} />
                                    </div>
                                    <p className="text-xs leading-snug text-foreground/90">
                                      {e.node.displayText}
                                    </p>
                                  </div>
                                ))}
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        ) : (
                          <p className="pl-3 pt-1 text-xs text-muted-foreground/70">No evidence found</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
