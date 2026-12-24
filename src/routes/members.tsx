import { createFileRoute } from "@tanstack/react-router";
import { Network } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

/** One org node. Fixed size keeps every card equal regardless of text length. */
function NodeCard({ node }: { node: Node }) {
  const divisionLabel = node.division ? DIVISIONS[node.division].name : "";
  return (
    <article className="flex h-36 w-60 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border border-border bg-card px-4 py-3 text-center shadow-sm">
      <p className="line-clamp-3 max-w-full break-words font-display text-base font-semibold leading-snug text-foreground">
        {node.position}
      </p>
      {node.name ? (
        <p className="line-clamp-1 max-w-full truncate text-sm text-foreground">{node.name}</p>
      ) : null}
      {divisionLabel || node.unit ? (
        <p className="line-clamp-2 max-w-full break-words text-xs font-medium uppercase leading-tight tracking-wide text-primary">
          {[divisionLabel, node.unit].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {node.period ? (
        <p className="line-clamp-1 max-w-full font-mono text-xs text-muted-foreground">
          Periode {node.period}
        </p>
      ) : null}
    </article>
  );
}

function TreeItemView({ item }: { item: TreeItem }) {
  return (
    <div className="flex flex-col items-center">
      <NodeCard node={item.node} />
      {item.children.length > 0 ? (
        <>
          {/* Vertical stem touches the bottom edge of the card. */}
          <span className="h-7 w-0.5 shrink-0 bg-border" aria-hidden="true" />
          <TreeBranch items={item.children} />
        </>
      ) : null}
    </div>
  );
}

/**
 * Connectors touch node edges: a single child uses a direct vertical line;
 * several children share one continuous horizontal bar with vertical drops.
 */
function TreeBranch({ items }: { items: TreeItem[] }) {
  if (items.length === 0) return null;
  if (items.length === 1) {
    return (
      <div className="flex justify-center">
        <TreeItemView item={items[0]!} />
      </div>
    );
  }
  return (
    <div className="flex items-start justify-center">
      {items.map((item, i) => {
        const first = i === 0;
        const last = i === items.length - 1;
        return (
          <div key={item.node.id} className="relative flex flex-col items-center px-3 pt-6">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0 h-0.5 bg-border",
                first ? "left-1/2 right-0" : last ? "left-0 right-1/2" : "left-0 right-0",
              )}
            />
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-0 h-6 w-0.5 -translate-x-1/2 bg-border"
            />
            <TreeItemView item={item} />
          </div>
        );
      })}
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const nodeCount = content?.structureNodes?.length ?? 0;

  // On narrow screens the chart is wider than the viewport; start centered on the top node.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let lastWidth = -1;
    const center = () => {
      lastWidth = el.clientWidth;
      setCanScroll(el.scrollWidth > el.clientWidth + 1);
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    };
    center();
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === lastWidth) return;
      lastWidth = el.clientWidth;
      setCanScroll(el.scrollWidth > el.clientWidth + 1);
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [nodeCount]);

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
        <div
          ref={scrollRef}
          role="region"
          aria-label="Bagan struktur organisasi"
          tabIndex={0}
          className="overflow-x-auto overscroll-x-contain pb-2 focus-visible:outline-3"
        >
          {tree.length === 0 ? (
            <EmptyState
              icon={Network}
              title="Struktur organisasi belum tersedia"
              description="Data jabatan dan pengurus akan ditampilkan setelah dikonfirmasi dan diberi izin publikasi oleh CCS."
            />
          ) : (
            <div className="mx-auto w-max min-w-full px-3 sm:px-2">
              <div className="flex items-start justify-center gap-10">
                {tree.map((item) => (
                  <TreeItemView key={item.node.id} item={item} />
                ))}
              </div>
            </div>
          )}
        </div>
        {canScroll ? (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Geser bagan ke kiri atau kanan untuk melihat seluruh struktur.
          </p>
        ) : null}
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
