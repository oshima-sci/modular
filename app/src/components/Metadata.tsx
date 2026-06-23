import { Link } from "react-router-dom";
import { Network, List } from "lucide-react";

interface MetadataProps {
  view: "graph" | "list";
  onViewChange: (view: "graph" | "list") => void;
}

export default function Metadata({ view, onViewChange }: MetadataProps) {
  const tab = (active: boolean) =>
    `flex items-center justify-center rounded-full p-1.5 transition-colors ${
      active
        ? "bg-foreground text-background shadow-sm"
        : "text-muted-foreground hover:bg-black/5"
    }`;

  return (
    <div className="fixed left-3 top-3 z-50 flex items-center gap-2 rounded-full border border-black/[0.06] bg-[#fdfcfd]/85 px-1.5 py-1 shadow-md ring-1 ring-black/5 backdrop-blur-xl">
      <Link to="/" className="px-2">
        <span className="font-display text-sm font-bold tracking-[0.18em] text-foreground">
          MODULAR
        </span>
      </Link>
      <span className="h-4 w-px bg-black/10" />
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onViewChange("graph")}
          title="Graph view"
          aria-label="Graph view"
          aria-pressed={view === "graph"}
          className={tab(view === "graph")}
        >
          <Network className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onViewChange("list")}
          title="List view"
          aria-label="List view"
          aria-pressed={view === "list"}
          className={tab(view === "list")}
        >
          <List className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
