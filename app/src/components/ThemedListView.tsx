import { useMemo } from "react";
import { FileText } from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { NodeCard, type NodeCardVariant } from "./ElementPanel/NodeCard";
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

const evidenceVariant = (linkType: string): NodeCardVariant =>
  linkType === "supports" || linkType === "contradicts" || linkType === "contextualizes"
    ? linkType
    : "observation";

const countEvidence = (items: EvidenceItem[]) => ({
  supports: items.filter((e) => e.linkType === "supports").length,
  contradicts: items.filter((e) => e.linkType === "contradicts").length,
  contextualizes: items.filter((e) => e.linkType === "contextualizes").length,
  total: items.length,
});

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
  const { nodeById, evidenceByClaim } = useMemo(() => {
    const byId = new Map<string, Node>();
    for (const n of graphData?.nodes ?? []) {
      byId.set(String(n.id), n);
      for (const mid of n.mergedNodeIds ?? []) byId.set(String(mid), n);
    }
    const ev = new Map<string, EvidenceItem[]>();
    for (const link of graphData?.links ?? []) {
      if (link.linkCategory !== "claim_to_observation") continue;
      const { src, tgt } = getLinkEndpoints(link);
      const sNode = byId.get(String(src));
      const tNode = byId.get(String(tgt));
      if (!sNode || !tNode) continue;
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
    return { nodeById: byId, evidenceByClaim: ev };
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

          return (
            <AccordionItem key={theme.id} value={theme.id} className="border-b-0">
              <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
                <span className="flex-1 pr-2">{theme.name}</span>
                <span className="ml-auto mr-2 flex shrink-0 items-center gap-2 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                  <span>{claimNodes.length} claims</span>
                  <span className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {paperCount}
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

                    return (
                      <div key={String(node.id)}>
                        <NodeCard
                          variant="claim"
                          badge={paperLabel(node)}
                          onClick={() => onNodeSelect(isSelected ? null : node)}
                          className={isSelected ? "ring-2 ring-orange-400" : ""}
                        >
                          <p className="font-medium">{node.displayText}</p>
                          {counts.total > 0 && (
                            <div className="mt-2">
                              <EvidenceDistributionBar counts={counts} />
                            </div>
                          )}
                        </NodeCard>

                        {evidence.length > 0 ? (
                          <Accordion type="single" collapsible className="pl-3">
                            <AccordionItem value="evidence" className="border-b-0">
                              <AccordionTrigger className="py-1 text-xs text-muted-foreground hover:no-underline">
                                Evidence ({evidence.length})
                              </AccordionTrigger>
                              <AccordionContent className="space-y-1 pt-1">
                                {evidence.map((e) => (
                                  <NodeCard
                                    key={String(e.node.id)}
                                    variant={evidenceVariant(e.linkType)}
                                    size="sm"
                                    badge={e.linkType}
                                    onClick={() => onNodeSelect(e.node)}
                                  >
                                    {e.node.displayText}
                                  </NodeCard>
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
