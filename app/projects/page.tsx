import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import GumballMachine, { type GumballItem } from "@/components/projects/GumballMachine";
import ProjectFooter from "@/components/projects/ProjectFooter";
import { PROJECTS, type Media } from "@/content/projects";

// The "projects" page: the pink gumball machine on the left (every gumball
// is a project, turn it for a random one) and the index of every project on
// the right, newest first.

export const metadata: Metadata = {
  title: "projects | Coralie Erasmus",
  description: "All projects by Coralie Erasmus, or turn the gumball machine for a random one.",
};

// The first picture of a project that actually exists in /public.
function coverImage(blocks: (typeof PROJECTS)[number]["blocks"]): Media | undefined {
  for (const b of blocks) {
    if (!("media" in b)) continue;
    for (const m of b.media) {
      if ((!m.type || m.type === "image") && fs.existsSync(path.join(process.cwd(), "public", m.src))) return m;
    }
  }
}

// The year in a project's kind, e.g. "ASSIGNMENT 2026" -> 2026.
const year = (kind: string) => Number(kind.match(/\d{4}/)?.[0] ?? 0);

export default function ProjectsPage() {
  // Newest year at the top; projects from the same year keep their order in projects.ts.
  const items: GumballItem[] = [...PROJECTS]
    .sort((a, b) => year(b.kind) - year(a.kind))
    .map((p) => {
      const cover = coverImage(p.blocks);
      return {
        slug: p.slug,
        name: p.name,
        title: p.title,
        kind: p.kind,
        tag: p.tags[0] ?? "",
        src: cover?.src,
        alt: cover?.alt,
      };
    });

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f7f7f7] text-black">
      <style>{":root{--page-bg:#f7f7f7}"}</style>

      <main className="px-5 pt-20 md:px-8 md:pt-24">
        <h1 className="sr-only">Projects</h1>
        <GumballMachine items={items} />
      </main>

      <ProjectFooter />
    </div>
  );
}
