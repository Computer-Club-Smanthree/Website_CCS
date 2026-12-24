import { createFileRoute } from "@tanstack/react-router";

import { DocumentEditor } from "@/components/admin/DocumentEditor";
import { Notice, PageHeader } from "@/components/admin/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PAGE_EDITORS } from "@/lib/admin/page-fields";
import { adminHead } from "@/lib/admin/route-helpers";

export const Route = createFileRoute("/admin/_ws/divisions")({
  head: () => adminHead("Divisi"),
  component: DivisionsAdminPage,
});

function DivisionsAdminPage() {
  return (
    <>
      <PageHeader
        title="Divisi"
        description="Profil Coding dan Graphic Design serta salinan halaman Ringkasan Divisi."
      />
      <Notice>
        Judul area fokus dan daftar tools yang sudah disetujui dipertahankan. Daftar karya di
        halaman divisi berasal dari modul Karya & Proyek.
      </Notice>
      <Tabs defaultValue="coding">
        <TabsList className="mb-4">
          <TabsTrigger value="coding">Coding</TabsTrigger>
          <TabsTrigger value="graphic-design">Graphic Design</TabsTrigger>
          <TabsTrigger value="overview">Ringkasan Divisi</TabsTrigger>
        </TabsList>
        <TabsContent value="coding">
          <DocumentEditor
            docKey="division-coding"
            fields={PAGE_EDITORS["division-coding"]!.fields}
          />
        </TabsContent>
        <TabsContent value="graphic-design">
          <DocumentEditor
            docKey="division-graphic-design"
            fields={PAGE_EDITORS["division-graphic-design"]!.fields}
          />
        </TabsContent>
        <TabsContent value="overview">
          <DocumentEditor docKey="page-divisions" fields={PAGE_EDITORS["page-divisions"]!.fields} />
        </TabsContent>
      </Tabs>
    </>
  );
}
