import { createFileRoute } from "@tanstack/react-router";
import { Network } from "lucide-react";

import { JoinCta } from "@/components/site/JoinCta";
import { EmptyState } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { DIVISIONS, type DivisionId } from "@/content/divisions";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/members")({
  head: () =>
    pageHead(
      "Struktur Organisasi",
      "Struktur organisasi CCS, Computer Club SMAN 3 Kotabumi: jabatan dan susunan pengurus yang sudah disetujui untuk ditampilkan.",
    ),
  component: StructurePage,
});

interface Node {
  id: string;
  position: string;
  name: string;
  unit: string;
  division: "" | DivisionId;
  period: string;
  sortOrder: number;
  parentId: string;
}

function buildTree(nodes: Node[]): { node: Node; children: TreeItem[] }[] {
  const byParent = new Map<string, Node[]>();
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) {
    const parent = n.parentId && ids.has(n.parentId) ? n.parentId : "";
    const list = byParent.get(parent) ?? [];
    list.push(n);
    byParent.set(parent, list);
  }
  const build = (parent: string): TreeItem[] =>
    (byParent.get(parent) ?? [])
      .sort((a, b) => a.sortOrder - b.sortOrder || a.position.localeCompare(b.position))
      .map((node) => ({ node, children: build(node.id) }));
  return build("");
}

type TreeItem = { node: Node; children: TreeItem[] };

function NodeCard({ node }: { node: Node }) {
  const divisionLabel = node.division ? DIVISIONS[node.division].name : "";
  return (
    <article className="w-full max-w-xs rounded-2xl border border-border bg-card p-5 text-center shadow-sm">
      <p className="font-display text-lg font-semibold text-foreground">{node.position}</p>
      {node.name ? <p className="mt-1 text-sm text-foreground">{node.name}</p> : null}
      {divisionLabel || node.unit ? (
        <p className="mt-1 text-xs font-medium uppercase tracking-wide text-primary">
          {[divisionLabel, node.unit].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {node.period ? (
        <p className="mt-1 font-mono text-xs text-muted-foreground">Periode {node.period}</p>
      ) : null}
    </article>
  );
}

function TreeBranch({ items, depth }: { items: TreeItem[]; depth: number }) {
  if (items.length === 0) return null;
  const single = items.length === 1;
  return (
    <div className={cn("flex flex-col items-center", depth > 0 && "mt-8")}>
      <ul
        className={cn(
          "flex w-full flex-col items-center gap-4",
          !single && "md:flex-row md:flex-wrap md:items-start md:justify-center md:gap-x-6",
        )}
      >
        {items.map((item) => (
          <li
            key={item.node.id}
            className="flex w-full flex-col items-center md:w-auto md:items-center"
          >
            <NodeCard node={item.node} />
            {item.children.length > 0 ? (
              <>
                <span className="h-8 w-0.5 bg-border" aria-hidden="true" />
                <TreeBranch items={item.children} depth={depth + 1} />
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StructurePage() {
  const { data: content } = usePublicContent();
  const doc = content?.documents.members ?? {};
  const nodes: Node[] = (content?.structureNodes ?? []).map((n) => ({
    id: n.id,
    position: n.position,
    name: n.name,
    unit: n.unit,
    division: n.division,
    period: n.period,
    sortOrder: n.sortOrder,
    parentId: n.parentId,
  }));
  const tree = buildTree(nodes);

  usePageMetadata(
    doc,
    "Struktur Organisasi | CCS SMAN 3 Kotabumi",
    "Struktur organisasi CCS, Computer Club SMAN 3 Kotabumi: jabatan dan susunan pengurus yang sudah disetujui untuk ditampilkan.",
  );

  return (
    <>
      <PageHero
        eyebrow={docText(doc, "hero.eyebrow", "Struktur Organisasi")}
        title={docText(doc, "hero.title", "Struktur Organisasi CCS")}
        description={docText(
          doc,
          "hero.description",
          "Susunan pengurus CCS, Computer Club SMAN 3 Kotabumi. Hanya jabatan yang sudah mendapat persetujuan yang ditampilkan di sini.",
        )}
      />

      <Section id="struktur">
        <SectionHeading
          eyebrow={docText(doc, "structure.eyebrow", "Organization Structure")}
          title={docText(doc, "structure.heading", "Susunan organisasi")}
          description={docText(
            doc,
            "structure.intro",
            "Bagan ini menunjukkan hubungan jabatan dalam organisasi CCS.",
          )}
        />
        <div className="overflow-x-auto pb-2">
          {tree.length === 0 ? (
            <EmptyState
              icon={Network}
              title="Struktur organisasi belum tersedia"
              description="Data jabatan dan pengurus akan ditampilkan setelah dikonfirmasi dan diberi izin publikasi oleh CCS."
            />
          ) : (
            <div className="mx-auto min-w-[18rem] max-w-5xl">
              <TreeBranch items={tree} depth={0} />
            </div>
          )}
        </div>
      </Section>

      <JoinCta
        eyebrow={docText(doc, "join.eyebrow", "Rekrutmen · Always Open")}
        title={docText(doc, "join.heading", "Pendaftaran CCS selalu terbuka")}
        text={docText(
          doc,
          "join.description",
          "Tertarik bergabung dengan CCS? Isi formulir pendaftaran dan pengurus CCS akan membantu langkah berikutnya.",
        )}
        buttonLabel={docText(doc, "join.ctaLabel", "Gabung CCS")}
      />
    </>
  );
}
