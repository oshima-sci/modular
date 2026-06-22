import { Link } from "react-router-dom";
import { useLibraries } from "@/hooks/useLibraries";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import IntroSection from "@/components/IntroSection";

export default function LibraryList() {
  const { data: libraries, isLoading, error } = useLibraries();

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-500">Error loading libraries</div>;

  return (
    <div className="h-screen w-screen overflow-hidden">
      <div className="uppercase p-2 text-black font-semibold">Modular</div>
      <div className="max-w-2xl mx-auto p-8 space-y-12 h-full overflow-y-auto pb-64">
        <IntroSection />
        <div className="flex flex-col gap-2">
          <h3>Explore example libraries</h3>
          {libraries?.map((lib) => (
            <Link key={lib.id} to={`/library/${lib.id}`}>
              <Card className="py-4 hover:bg-accent/50 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold">{lib.title}</CardTitle>
                    {lib.stats && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {lib.stats.total_papers} papers · {lib.stats.total_extracts} claims &amp; observations ·{" "}
                        {lib.stats.total_links} links
                      </p>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" asChild>
                    <span>
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </Button>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
