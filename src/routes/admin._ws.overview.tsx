import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { EmptyBox, ErrorBox, LoadingBox, PageHeader, Tag } from "@/components/admin/ui";
import { useActivity, useCollection } from "@/hooks/use-admin-data";
import { COLLECTION_LABELS } from "@/lib/admin/labels";
import { adminHead, formatDateTime } from "@/lib/admin/route-helpers";
import { overviewCounts } from "@/lib/admin/rules";

export const Route = createFileRoute("/admin/_ws/overview")({
  head: () => adminHead("Ringkasan"),
  component: OverviewPage,
});

const CARD =
  "block rounded-lg border border-border bg-card p-4 outline-hidden transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring";

function OverviewPage() {
  const { data: auth } = useQuery<{ user: { roles: string[] } | null }>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) return { user: null };
      return res.json();
    },
    retry: false,
  });
  const roles = auth?.user?.roles ?? [];
  const isAdmin = roles.includes("administrator");
  const canContent = isAdmin || roles.includes("content_manager");
  const canRecruit = isAdmin || roles.includes("recruitment_manager");
  const applicants = useCollection("applicants", { enabled: canRecruit });
  const programs = useCollection("programs", { enabled: canContent });
  const creations = useCollection("creations", { enabled: canContent });
  const news = useCollection("news", { enabled: canContent });
  const gallery = useCollection("gallery", { enabled: canContent });
  const structureNodes = useCollection("structureNodes", { enabled: canContent });
  const activity = useActivity();
  const queries = [
    ...(canRecruit ? [applicants] : []),
    ...(canContent ? [programs, creations, news, gallery, structureNodes] : []),
    activity,
  ];

  const header = (
    <PageHeader
      title="Ringkasan"
      description="Angka di bawah dihitung langsung dari sumber data server."
    />
  );
  if (!auth || queries.some((q) => q.isPending))
    return (
      <>
        {header}
        <LoadingBox />
      </>
    );
  if (queries.some((q) => q.isError))
    return (
      <>
        {header}
        <ErrorBox onRetry={() => queries.forEach((q) => void q.refetch())} />
      </>
    );

  const counts = overviewCounts({
    applicants: applicants.data ?? [],
    programs: programs.data ?? [],
    creations: creations.data ?? [],
    news: news.data ?? [],
    gallery: gallery.data ?? [],
    members: [],
    structureNodes: structureNodes.data ?? [],
  });
  const log = activity.data ?? [];
  const drafts = [
    { to: "/admin/programs", label: COLLECTION_LABELS.programs, n: counts.unpublished.programs },
    { to: "/admin/creations", label: COLLECTION_LABELS.creations, n: counts.unpublished.creations },
    { to: "/admin/news", label: COLLECTION_LABELS.news, n: counts.unpublished.news },
    { to: "/admin/gallery", label: COLLECTION_LABELS.gallery, n: counts.unpublished.gallery },
    {
      to: "/admin/members",
      label: COLLECTION_LABELS.structureNodes,
      n: (structureNodes.data ?? []).filter((node) => node.publish === "draft").length,
    },
  ];
  const draftTotal = drafts.reduce((sum, d) => sum + d.n, 0);

  return (
    <>
      {header}
      <div className="grid gap-4 sm:grid-cols-3">
        {canRecruit ? (
          <>
            <Link to="/admin/recruitment" search={{ status: "new" }} className={CARD}>
              <p className="mt-2 font-display text-3xl font-semibold">{counts.newApplicants}</p>
              <p className="text-sm text-muted-foreground">Pendaftaran baru</p>
            </Link>
            <Link to="/admin/recruitment" search={{ status: "in-review" }} className={CARD}>
              <p className="mt-2 font-display text-3xl font-semibold">{counts.followUp}</p>
              <p className="text-sm text-muted-foreground">Perlu tindak lanjut</p>
            </Link>
          </>
        ) : null}
        {canContent ? (
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mt-2 font-display text-3xl font-semibold">{draftTotal}</p>
            <p className="text-sm text-muted-foreground">Konten berstatus draf</p>
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {canContent ? (
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="font-display text-base font-semibold">Draf per modul</h2>
            {draftTotal === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Tidak ada draf.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {drafts
                  .filter((d) => d.n > 0)
                  .map((d) => (
                    <li key={d.to} className="flex items-center justify-between gap-3">
                      <Link to={d.to} className="text-primary underline-offset-4 hover:underline">
                        {d.label}
                      </Link>
                      <span className="font-mono">{d.n}</span>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        ) : null}
        {canContent ? (
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="font-display text-base font-semibold">Kegiatan mendatang</h2>
            {counts.upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Belum ada kegiatan berstatus mendatang.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {counts.upcoming.map((p) => (
                  <li key={p.id}>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.date || "Tanggal belum diisi"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-display text-base font-semibold">Aktivitas terbaru</h2>
          {log.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {log.slice(0, 8).map((e) => (
                <li key={e.id}>
                  <p>{e.text}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(e.at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {canRecruit && (applicants.data ?? []).length === 0 && draftTotal === 0 ? (
        <div className="mt-6">
          <EmptyBox
            title="Belum ada data"
            text="Sumber data aktif tidak berisi pendaftaran maupun konten."
          />
        </div>
      ) : null}
    </>
  );
}
