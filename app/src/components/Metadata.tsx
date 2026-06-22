import { Link } from "react-router-dom";
import { Network, List } from "lucide-react";

interface MetadataProps {
  view: "graph" | "list";
  onViewChange: (view: "graph" | "list") => void;
}

export default function Metadata({ view, onViewChange }: MetadataProps) {
  return (
    <div className="fixed left-3 top-3 z-50 flex items-center gap-3">
      <Link to="/">
        <div className="px-1 font-semibold uppercase text-black">Modular</div>
      </Link>
      <div className="flex overflow-hidden rounded-lg border border-border bg-background/90 shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={() => onViewChange("graph")}
          title="Graph view"
          aria-label="Graph view"
          aria-pressed={view === "graph"}
          className={`p-2 transition-colors ${
            view === "graph"
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:bg-accent/50"
          }`}
        >
          <Network className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onViewChange("list")}
          title="List view"
          aria-label="List view"
          aria-pressed={view === "list"}
          className={`p-2 transition-colors ${
            view === "list"
              ? "bg-accent text-foreground"
              : "text-muted-foreground hover:bg-accent/50"
          }`}
        >
          <List className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
