import { Link } from "@tanstack/react-router";
import { AtSign, Mail, MapPin, MessageCircle } from "lucide-react";

import { NAV, SITE } from "@/content/site";
import { docText, usePublicContent } from "@/hooks/use-public-content";

import { JoinButton } from "./JoinButton";

import { Container } from "./Section";

const NAV_KEYS: Record<string, string> = {
  "/": "nav.home",
  "/about": "nav.about",
  "/divisions": "nav.divisions",
  "/programs": "nav.programs",
  "/creations": "nav.creations",
  "/news": "nav.news",
  "/gallery": "nav.gallery",
  "/members": "nav.members",
};

function Pending({ children }: { children: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm text-ink-muted">
      {children} <span className="text-xs text-muted-foreground">Belum tersedia</span>
    </span>
  );
}

export function SiteFooter() {
  const { data: content } = usePublicContent();
  const settings = content?.documents.settings;
  const shortName = docText(settings, "shortName", SITE.shortName);
  const fullName = docText(settings, "fullName", SITE.fullName);
  const school = docText(settings, "school", SITE.school);
  const email = docText(settings, "email", "");
  const whatsapp = docText(settings, "whatsapp", "");
  const address = docText(settings, "address", "");
  const footerNote = docText(settings, "footerNote", "");
  const socials = [1, 2, 3]
    .map((n) => ({
      label: docText(settings, `social.${n}.label`, ""),
      url: docText(settings, `social.${n}.url`, ""),
    }))
    .filter((s) => s.url !== "");

  return (
    <footer className="surface-ink">
      <Container className="py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl font-bold">{shortName}</p>
            <p className="mt-1 text-sm text-ink-muted">{fullName}</p>
            <p className="mt-6 text-sm leading-relaxed text-ink-muted">
              {footerNote || "Pendaftaran selalu terbuka untuk siswa SMAN 3 Kotabumi."}
            </p>
            <div className="mt-4">
              <JoinButton size="default" className="min-h-11">
                Gabung CCS
              </JoinButton>
            </div>
          </div>

          <nav aria-label="Tautan cepat">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              Tautan cepat
            </h2>
            <ul className="mt-2 space-y-0.5">
              {NAV.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-11 min-w-11 items-center text-sm text-ink-muted underline-offset-4 hover:text-ink-foreground hover:underline"
                  >
                    {docText(settings, NAV_KEYS[item.to] ?? "", item.label)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/recruitment"
                  className="inline-flex min-h-11 min-w-11 items-center text-sm text-ink-muted underline-offset-4 hover:text-ink-foreground hover:underline"
                >
                  Rekrutmen
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              Media sosial
            </h2>
            <ul className="mt-2 space-y-0.5">
              {socials.length === 0
                ? ["Media sosial 1", "Media sosial 2", "Media sosial 3"].map((label) => (
                    <li key={label} className="flex items-center gap-2">
                      <AtSign className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      <Pending>{label}</Pending>
                    </li>
                  ))
                : socials.map((s) => (
                    <li key={s.url} className="flex items-center gap-2">
                      <AtSign className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex min-h-11 items-center text-sm text-ink-muted underline-offset-4 hover:text-ink-foreground hover:underline"
                      >
                        {s.label || s.url}
                      </a>
                    </li>
                  ))}
            </ul>
          </div>

          <div className="space-y-8">
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Kontak
              </h2>
              <ul className="mt-2 space-y-0.5">
                <li className="flex items-center gap-2">
                  <Mail className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  {email ? (
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex min-h-11 items-center text-sm text-ink-muted underline-offset-4 hover:text-ink-foreground hover:underline"
                    >
                      {email}
                    </a>
                  ) : (
                    <Pending>Email</Pending>
                  )}
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  {whatsapp ? (
                    <span className="text-sm">{whatsapp}</span>
                  ) : (
                    <Pending>WhatsApp</Pending>
                  )}
                </li>
              </ul>
            </div>
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Lokasi
              </h2>
              <p className="mt-4 flex items-start gap-2 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                <span>
                  {school}
                  <br />
                  {address ? (
                    <span className="text-ink-muted">{address}</span>
                  ) : (
                    <Pending>Alamat lengkap</Pending>
                  )}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-sm text-ink-muted">
          © {new Date().getFullYear()} {shortName} — {fullName}.
        </div>
      </Container>
    </footer>
  );
}
