import { createFileRoute } from "@tanstack/react-router";

import { DocumentEditor } from "@/components/admin/DocumentEditor";
import { Notice, PageHeader } from "@/components/admin/ui";
import { PAGE_EDITORS } from "@/lib/admin/page-fields";
import { adminHead } from "@/lib/admin/route-helpers";

export const Route = createFileRoute("/admin/_ws/about")({
  head: () => adminHead("Tentang CCS"),
  component: AboutAdminPage,
});

function AboutAdminPage() {
  const config = PAGE_EDITORS.about!;
  return (
    <>
      <PageHeader
        title="Tentang CCS"
        description="Konten halaman Tentang CCS. Tidak ada bagian Sejarah."
      />
      <Notice>
        Nilai inti dan sasaran adalah daftar yang dapat ditambah, dihapus, dan diurutkan.
      </Notice>
      <DocumentEditor docKey="about" fields={config.fields} />
    </>
  );
}
