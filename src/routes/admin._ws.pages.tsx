import { createFileRoute } from "@tanstack/react-router";

import { DocumentEditor } from "@/components/admin/DocumentEditor";
import { Notice, PageHeader } from "@/components/admin/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PAGE_EDITORS } from "@/lib/admin/page-fields";
import { adminHead } from "@/lib/admin/route-helpers";
import type { DocumentKey } from "@/lib/admin/types";

export const Route = createFileRoute("/admin/_ws/pages")({
  head: () => adminHead("Konten Halaman"),
  component: PageContentAdmin,
});

const PAGES: { key: DocumentKey; label: string }[] = [
  { key: "page-home", label: "Beranda" },
  { key: "about", label: "Tentang CCS" },
  { key: "page-divisions", label: "Ringkasan Divisi" },
  { key: "division-coding", label: "Coding Division" },
  { key: "division-graphic-design", label: "Graphic Design Division" },
  { key: "page-programs", label: "Program & Kegiatan" },
  { key: "page-creations", label: "Karya & Proyek" },
  { key: "page-news", label: "Berita & Informasi" },
  { key: "page-gallery", label: "Galeri" },
  { key: "page-members", label: "Struktur Organisasi" },
];

function PageContentAdmin() {
  return (
    <>
      <PageHeader
        title="Konten Halaman"
        description="Sepuluh halaman publik yang salinannya dapat dikelola di sini. Halaman Rekrutmen sengaja tidak termasuk."
      />
      <Notice>
        Setiap halaman disimpan sebagai draf lalu diterbitkan terpisah. Konten yang belum
        diterbitkan tidak tampil di situs publik. Nilai yang belum diisi memakai teks bawaan situs.
      </Notice>
      <Tabs defaultValue="page-home">
        <TabsList className="mb-4 h-auto flex-wrap justify-start">
          {PAGES.map((p) => (
            <TabsTrigger key={p.key} value={p.key}>
              {p.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {PAGES.map((p) => {
          const config = PAGE_EDITORS[p.key];
          return (
            <TabsContent key={p.key} value={p.key} className="space-y-4">
              {config ? (
                <>
                  <div>
                    <h2 className="font-display text-lg font-semibold">{config.title}</h2>
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                  </div>
                  <DocumentEditor docKey={p.key} fields={config.fields} />
                </>
              ) : null}
            </TabsContent>
          );
        })}
      </Tabs>
    </>
  );
}
