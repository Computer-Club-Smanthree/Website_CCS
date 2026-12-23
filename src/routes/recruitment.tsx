import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  MessageCircle,
  Rocket,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import { PendingText } from "@/components/site/Placeholder";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DIVISIONS, DIVISION_LIST } from "@/content/divisions";
import { docText, usePageMetadata, usePublicContent } from "@/hooks/use-public-content";
import {
  DEFAULT_RECRUITMENT_BENEFITS,
  DEFAULT_RECRUITMENT_FAQ,
  DEFAULT_RECRUITMENT_TEXT,
  getPublishedRecruitmentDoc,
  parseBenefits,
  parseFaq,
  parseSteps,
} from "@/lib/recruitment-cms";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { MEMBERSHIP_DIVISIONS, focusFromChoice, type FocusPreference } from "@/lib/recruitment";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/recruitment")({
  validateSearch: z.object({ fokus: z.string().optional(), divisi: z.string().optional() }),
  head: () =>
    pageHead(
      "Rekrutmen",
      "Pendaftaran CCS selalu terbuka untuk siswa SMAN 3 Kotabumi. Kenali minatmu dan mulai belajar di Coding serta Graphic Design.",
    ),
  component: RecruitmentPage,
});

const BENEFIT_ICONS = [Rocket, Layers, Users, Sparkles];

const FOCUS_OPTIONS: readonly {
  value: FocusPreference | "";
  label: string;
  description: string;
}[] = [
  { value: "coding", label: "Coding", description: "Logika, kode, dan teknologi." },
  {
    value: "graphic-design",
    label: "Graphic Design",
    description: "Bentuk, warna, dan pesan visual.",
  },
  {
    value: "",
    label: "Belum tahu",
    description: "Biarkan kosong. Kamu tetap bisa mencoba keduanya.",
  },
];

interface Submission {
  name: string;
  kelas: string;
  focusPreference: FocusPreference | null;
}

function RecruitmentPage() {
  const { fokus, divisi } = Route.useSearch();
  const prefill = focusFromChoice(fokus ?? divisi);
  const [focus, setFocus] = useState<FocusPreference | "">(() => prefill ?? "");
  const [name, setName] = useState("");
  const [kelas, setKelas] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    consent?: string;
    submit?: string;
  }>({});
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Submission | null>(null);
  const { data: publicContent } = usePublicContent();
  const recruitmentDoc = getPublishedRecruitmentDoc(publicContent);
  const t = (key: keyof typeof DEFAULT_RECRUITMENT_TEXT) =>
    docText(recruitmentDoc, key, DEFAULT_RECRUITMENT_TEXT[key]);
  const benefits = parseBenefits(recruitmentDoc?.["benefits.items"], DEFAULT_RECRUITMENT_BENEFITS);
  const steps = parseSteps(recruitmentDoc?.["process.steps"]);
  const faqItems = parseFaq(recruitmentDoc?.["faq.items"], DEFAULT_RECRUITMENT_FAQ);
  const introText = docText(recruitmentDoc, "intro.text", DEFAULT_RECRUITMENT_TEXT["intro.text"]);
  const requirementsCustom = docText(recruitmentDoc, "requirements.pendingText", "").trim();
  const recruitmentEnabled = publicContent?.recruitment.enabled ?? false;
  const confirmRef = useRef<HTMLHeadingElement>(null);

  usePageMetadata(
    recruitmentDoc,
    DEFAULT_RECRUITMENT_TEXT["seo.title"],
    DEFAULT_RECRUITMENT_TEXT["seo.description"],
  );

  // A new join path (e.g. another Join button) re-applies its focus prefill.
  useEffect(() => {
    setFocus(focusFromChoice(fokus ?? divisi) ?? "");
  }, [fokus, divisi]);

  useEffect(() => {
    if (submitted) confirmRef.current?.focus();
  }, [submitted]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Isi nama lengkapmu.";
    if (!phone.trim()) next.phone = "Isi nomor HP/WhatsApp aktifmu.";
    else if (!normalizeIndonesianPhone(phone))
      next.phone = "Nomor tidak valid. Gunakan format nomor Indonesia, contoh 08xxxxxxxxxx.";
    if (!consent) next.consent = "Persetujuan penggunaan data wajib dicentang.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (!recruitmentEnabled) {
      setErrors({
        submit:
          "Pendaftaran online belum diaktifkan oleh pengurus CCS. Silakan hubungi pengurus secara langsung.",
      });
      return;
    }

    const payload = {
      name: name.trim(),
      kelas: kelas.trim(),
      phone: phone.trim(),
      divisions: [...MEMBERSHIP_DIVISIONS],
      focusPreference: focus === "" ? null : focus,
      reason: reason.trim(),
      consent: true,
    };

    setSubmitting(true);
    try {
      const res = await fetch("/api/public/recruitment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      let data: {
        error?: string;
        whatsappUrl?: string;
        whatsappLink?: string;
        whatsapp?: string;
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {};
      }
      if (!res.ok) {
        setErrors({
          submit:
            data.error ||
            "Pendaftaran belum dapat diproses saat ini. Periksa kembali isian atau coba beberapa saat lagi.",
        });
        return;
      }
      const rawLink = data.whatsappUrl || data.whatsappLink || data.whatsapp || null;
      const link = rawLink && rawLink.startsWith("https://") ? rawLink : null;
      setWhatsappUrl(link);
      setSubmitted({
        name: payload.name,
        kelas: payload.kelas,
        focusPreference: payload.focusPreference,
      });
      if (link) {
        try {
          window.open(link, "_blank", "noopener,noreferrer");
        } catch {
          // Fall back to the manual button below.
        }
      }
    } catch {
      setErrors({
        submit:
          "Terjadi gangguan koneksi saat mengirim formulir. Pastikan jaringan stabil sebelum mencoba kembali.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSubmitted(null);
    setWhatsappUrl(null);
    setName("");
    setKelas("");
    setPhone("");
    setReason("");
    setConsent(false);
    setErrors({});
    setFocus(prefill ?? "");
  };

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
      >
        <Button asChild size="lg" variant="gold">
          <a href="#formulir">
            {t("hero.ctaLabel")} <ArrowRight aria-hidden="true" />
          </a>
        </Button>
      </PageHero>

      {introText.trim() ? (
        <Section id="pengantar">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {introText}
            </p>
          </div>
        </Section>
      ) : null}

      <Section id="alasan" tone={introText.trim() ? "muted" : "default"}>
        <SectionHeading eyebrow={t("benefits.eyebrow")} title={t("benefits.heading")} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b, i) => {
            const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length] ?? Sparkles;
            return (
              <li key={b.id} className="rounded-2xl border border-border bg-card p-6">
                <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="dua-divisi" tone="muted">
        <SectionHeading
          eyebrow={t("membership.eyebrow")}
          title={t("membership.heading")}
          description={t("membership.description")}
        />
        <div className="grid gap-5 md:grid-cols-2">
          {DIVISION_LIST.map((d) => (
            <article key={d.id} className="rounded-2xl border border-border bg-card p-6">
              <h3 className="font-display text-xl font-semibold">{d.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d.focusAreas.join(" · ")}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="syarat">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <SectionHeading eyebrow={t("requirements.eyebrow")} title={t("requirements.heading")} />
          {requirementsCustom ? (
            <p className="whitespace-pre-wrap text-base leading-relaxed text-muted-foreground">
              {requirementsCustom}
            </p>
          ) : (
            <PendingText>{DEFAULT_RECRUITMENT_TEXT["requirements.pendingText"]}</PendingText>
          )}
        </div>
      </Section>

      {steps.length > 0 ? (
        <Section id="tahapan">
          <SectionHeading
            eyebrow={t("process.eyebrow")}
            title={t("process.heading")}
            description={t("process.description") || undefined}
          />
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, idx) => (
              <li key={step.id} className="rounded-2xl border border-border bg-card p-6">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  Langkah {idx + 1}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                {step.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      <Section id="formulir" tone="muted" className="scroll-mt-28">
        <div className="mx-auto max-w-2xl">
          <SectionHeading
            eyebrow={t("form.eyebrow")}
            title={t("form.heading")}
            description={t("form.description")}
          />
          {!recruitmentEnabled ? (
            <div className="mb-6 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
              Pendaftaran online belum diaktifkan. Kolom, syarat, dan teks persetujuan belum final,
              dan data yang kamu isi <strong>tidak dikirim maupun disimpan</strong>.
            </div>
          ) : null}

          {submitted ? (
            <div className="space-y-6" data-testid="submission-confirmation">
              <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="size-6 text-primary" aria-hidden="true" />
                </div>
                <h3
                  ref={confirmRef}
                  tabIndex={-1}
                  className="mt-3 text-2xl font-bold outline-hidden"
                >
                  {recruitmentEnabled ? t("confirmation.title") : t("confirmation.previewTitle")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {recruitmentEnabled
                    ? t("confirmation.description")
                    : t("confirmation.previewDescription")}
                </p>
                <dl className="mt-5 divide-y divide-border rounded-xl border border-border text-sm">
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 px-4 py-2.5">
                    <dt className="font-medium">Nama</dt>
                    <dd>{submitted.name}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 px-4 py-2.5">
                    <dt className="font-medium">Kelas</dt>
                    <dd>{submitted.kelas || "—"}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 px-4 py-2.5">
                    <dt className="font-medium">Keanggotaan</dt>
                    <dd data-testid="confirmed-divisions">
                      {MEMBERSHIP_DIVISIONS.map((d) => DIVISIONS[d].name).join(" + ")}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 px-4 py-2.5">
                    <dt className="font-medium">Minat utama</dt>
                    <dd data-testid="confirmed-focus">
                      {submitted.focusPreference
                        ? DIVISIONS[submitted.focusPreference].name
                        : "Belum ditentukan"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-3xl border-2 border-dashed border-border bg-card p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <MessageCircle className="size-6 text-primary" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-xl font-bold">{t("confirmation.whatsappHeading")}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {whatsappUrl
                    ? t("confirmation.whatsappDescription")
                    : t("confirmation.whatsappMissingDescription")}
                </p>
                {whatsappUrl ? (
                  <Button asChild className="mt-5" size="lg">
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                      <MessageCircle aria-hidden="true" /> {t("confirmation.whatsappButtonLabel")}
                    </a>
                  </Button>
                ) : (
                  <Button className="mt-5" size="lg" disabled>
                    <MessageCircle aria-hidden="true" /> {t("confirmation.whatsappButtonLabel")}
                  </Button>
                )}
              </div>

              <Button variant="outline" size="lg" onClick={reset}>
                <RotateCcw aria-hidden="true" /> Isi ulang formulir
              </Button>
            </div>
          ) : (
            <form
              onSubmit={onSubmit}
              noValidate
              aria-busy={submitting}
              className="space-y-6 rounded-3xl border border-border bg-card p-6 sm:p-8"
            >
              <div className="space-y-2">
                <Label htmlFor="nama">
                  {t("form.nameLabel")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="nama"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name)
                      setErrors(({ name: _name, ...rest }) => rest);
                  }}
                  maxLength={100}
                  autoComplete="name"
                  disabled={submitting}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "nama-error" : undefined}
                />
                {errors.name ? (
                  <p id="nama-error" role="alert" className="text-sm font-medium text-destructive">
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="kelas">{t("form.kelasLabel")}</Label>
                <Input
                  id="kelas"
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  maxLength={30}
                  disabled={submitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telepon">
                  {t("form.phoneLabel")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="telepon"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone)
                      setErrors(({ phone: _phone, ...rest }) => rest);
                  }}
                  maxLength={20}
                  placeholder={t("form.phonePlaceholder")}
                  inputMode="tel"
                  autoComplete="tel"
                  disabled={submitting}
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone ? "telepon-hint telepon-error" : "telepon-hint"}
                />
                <p id="telepon-hint" className="text-xs text-muted-foreground">
                  {t("form.phoneHint")}
                </p>
                {errors.phone ? (
                  <p
                    id="telepon-error"
                    role="alert"
                    className="text-sm font-medium text-destructive"
                  >
                    {errors.phone}
                  </p>
                ) : null}
              </div>

              <div className="rounded-xl border border-border bg-secondary/60 p-4 text-sm">
                <p className="font-medium">{t("membership.cardTitle")}</p>
                <p className="mt-1 text-muted-foreground">{t("membership.cardDescription")}</p>
              </div>

              <fieldset aria-describedby="fokus-hint">
                <legend className="text-sm font-medium">{t("form.focusLegend")}</legend>
                <p id="fokus-hint" className="mt-1 text-sm text-muted-foreground">
                  {t("form.focusHint")}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {FOCUS_OPTIONS.map((o) => {
                    const on = focus === o.value;
                    return (
                      <label key={o.value || "none"} className="relative block cursor-pointer">
                        <input
                          type="radio"
                          name="fokus"
                          value={o.value}
                          checked={on}
                          disabled={submitting}
                          onChange={() => setFocus(o.value)}
                          className="peer sr-only"
                        />
                        <span
                          className={cn(
                            "flex h-full flex-col rounded-xl border-2 p-4 transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                            on
                              ? "border-primary bg-accent"
                              : "border-border hover:border-primary/50",
                          )}
                        >
                          <span className="font-medium">{o.label}</span>
                          <span className="mt-1 text-xs text-muted-foreground">
                            {o.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-2">
                <Label htmlFor="alasan-gabung">{t("form.reasonLabel")}</Label>
                <Textarea
                  id="alasan-gabung"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  rows={4}
                  disabled={submitting}
                />
              </div>

              <div className="space-y-2 rounded-xl border border-border bg-secondary/60 p-4 text-sm">
                <p className="font-medium">{t("form.consentHeading")}</p>
                <p id="persetujuan-info" className="text-muted-foreground">
                  {t("form.consentNotice")}
                </p>
                <label htmlFor="persetujuan-data" className="flex cursor-pointer items-start gap-3">
                  <input
                    id="persetujuan-data"
                    type="checkbox"
                    checked={consent}
                    disabled={submitting}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      if (errors.consent)
                        setErrors(({ consent: _consent, ...rest }) => rest);
                    }}
                    className="mt-1 size-4 shrink-0 accent-primary"
                    aria-invalid={!!errors.consent}
                    aria-describedby={
                      errors.consent ? "persetujuan-info persetujuan-error" : "persetujuan-info"
                    }
                  />
                  <span>
                    {t("form.consentCheckboxLabel")} <span className="text-destructive">*</span>
                  </span>
                </label>
                {errors.consent ? (
                  <p
                    id="persetujuan-error"
                    role="alert"
                    className="text-sm font-medium text-destructive"
                  >
                    {errors.consent}
                  </p>
                ) : null}
              </div>

              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
                {submitting
                  ? "Mengirim…"
                  : recruitmentEnabled
                    ? t("form.submitLabel")
                    : t("form.submitDisabledLabel")}{" "}
                <ArrowRight aria-hidden="true" />
              </Button>
              {errors.submit ? (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {errors.submit}
                </div>
              ) : null}
            </form>
          )}
        </div>
      </Section>

      <Section id="faq">
        <div className="mx-auto max-w-2xl">
          <SectionHeading eyebrow={t("faq.eyebrow")} title={t("faq.heading")} />
          <Accordion
            type="single"
            collapsible
            className="rounded-2xl border border-border bg-card px-5"
          >
            {faqItems.map((item) => (
              <AccordionItem key={item.id} value={item.id} className="last:border-b-0">
                <AccordionTrigger className="text-left text-base font-semibold">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent>
                  {item.answer ? (
                    <p className="leading-relaxed text-muted-foreground">{item.answer}</p>
                  ) : (
                    <PendingText>Jawaban resmi belum diberikan oleh CCS.</PendingText>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Section>
    </>
  );
}
