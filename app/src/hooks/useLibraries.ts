import { useQuery } from "@tanstack/react-query";

export interface LibraryStats {
  total_papers: number;
  total_extracts: number;
  total_links: number;
}

export interface Library {
  id: string;
  owner_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
  stats?: LibraryStats;
}

// Static showcase: libraries are served as prebuilt JSON from /public/libraries.
async function fetchLibraries(): Promise<Library[]> {
  const response = await fetch(`/libraries/index.json`);
  if (!response.ok) {
    throw new Error(`Failed to fetch libraries: ${response.statusText}`);
  }
  return response.json();
}

export function useLibraries() {
  return useQuery({
    queryKey: ["libraries"],
    queryFn: fetchLibraries,
  });
}
