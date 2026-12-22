import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowUpLeft, Search, ShieldCheck, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfig } from "@/config/app";
import { isPublicFirstAidTopicVisible } from "@/lib/public-content";
import {
  classifyFirstAidIntent,
  matchesFirstAidIntent,
} from "@/lib/first-aid-intent-router";
import { FirstAidCard, EmergencyAlert, LoadingState, ErrorState } from "@/components/health/cards";
import { PageVisualHeader } from "@/components/health/PageVisualHeader";
import { MedicalDisclaimer } from "@/components/health/MedicalDisclaimer";
import { localized, useI18n } from "@/i18n";
import { arabicIncludes } from "@/lib/arabic";
import { cn } from "@/lib/utils";
import firstAidGuide from "@/assets/first-aid-guide.jpg";
import firstAidSticker from "@/assets/sticker-first-aid.png";

const topicsQuery = queryOptions({
  queryKey: ["first-aid-topics", appConfig.contentMode],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("first_aid_topics")
      .select("*")
      .order("priority");

    if (error) throw error;
    return data.filter((topic) => isPublicFirstAidTopicVisible(topic, appConfig.contentMode));
  },
});

export const Route = createFileRoute("/first-aid/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(topicsQuery),
  head: () => ({
    links: [{ rel: "canonical", href: "https://pixel-perfect-display-7040.lovable.app/first-aid" }],
    meta: [
      { property: "og:url", content: "https://pixel-perfect-display-7040.lovable.app/first-aid" },
      { title: "الإسعافات الأولية — مؤشر صحي" },
      { name: "description", content: "دليل مبسط للتعامل الأولي مع الحالات الشائعة." },
      { property: "og:title", content: "الإسعافات الأولية — مؤشر صحي" },
      { property: "og:description", content: "النزيف، الحروق، الاختناق، الإغماء وغيرها." },
    ],
  }),
  pendingComponent: LoadingState,
  errorComponent: () => <ErrorState />,
  component: FirstAid,
});

function FirstAid() {
  const { data: topics } = useSuspenseQuery(topicsQuery);
  const { lang, dir, t } = useI18n();
  const [q, setQ] = useState("");

  const intentMatches = useMemo(
    () => classifyFirstAidIntent(q, 3),
    [q],
  );
  const intentCodes = useMemo(
    () => new Set<string>(intentMatches.map((match) => match.code)),
    [intentMatches],
  );

  const suggestedTopics = useMemo(
    () =>
      intentMatches
        .map((match) =>
          topics.find((topic) => topic.code === match.code),
        )
        .filter((topic): topic is (typeof topics)[number] => Boolean(topic)),
    [intentMatches, topics],
  );

  const list = topics.filter((topic) => {
    const label = localized(
      topic as unknown as Record<string, unknown>,
      "title",
      lang,
    );
    if (!label) return false;

    const needle = q.trim();
    if (!needle) return true;

    const directMatch =
      lang === "ar"
        ? arabicIncludes(label, needle)
        : label.toLowerCase().includes(needle.toLowerCase()) ||
          topic.code.toLowerCase().includes(needle.toLowerCase());

    return (
      directMatch ||
      intentCodes.has(topic.code) ||
      matchesFirstAidIntent(needle, topic.code)
    );
  });

  return (
    <div>
      <PageVisualHeader title={t("firstAid.title")} subtitle={t("firstAid.subtitle")} image={firstAidGuide} imageAlt="حقيبة إسعافات أولية منظمة" sticker={firstAidSticker}>
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-primary-soft p-3 text-xs leading-5 text-primary">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          <span>{t("firstAid.publicHint")}</span>
        </div>
      </PageVisualHeader>

      <EmergencyAlert className="mb-4" />
      <MedicalDisclaimer text={t("medical.firstAidDisclaimer")} className="mb-4" />

      <label className="relative mb-6 block">
        <Search className={cn("absolute inset-y-0 my-auto size-5 text-muted-foreground", dir === "rtl" ? "right-4" : "left-4")} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={t("firstAid.search")}
          placeholder={t("firstAid.search")}
          className={cn(
            "w-full rounded-2xl border border-input bg-card py-3.5 text-sm outline-none focus:ring-2 focus:ring-ring",
            dir === "rtl" ? "pr-12 pl-4" : "pl-12 pr-4",
          )}
        />
      </label>

      {q.trim() && suggestedTopics.length ? (
        <section className="mb-6 rounded-3xl bg-primary-soft/70 p-4 ring-1 ring-primary/15">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-card text-primary ring-1 ring-primary/10">
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">
                اقتراحات من وصفك
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                هذه مطابقة موضوعية محلية وليست تشخيصًا أو قرارًا طبيًا.
                اختر الموضوع الأقرب لما حدث.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {suggestedTopics.map((topic) => {
                  const label =
                    localized(
                      topic as unknown as Record<string, unknown>,
                      "title",
                      lang,
                    ) ?? topic.code;

                  return (
                    <Link
                      key={topic.id}
                      to="/first-aid/$slug"
                      params={{ slug: topic.code }}
                      className="inline-flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-xs font-bold text-primary ring-1 ring-border"
                    >
                      {label}
                      <ArrowUpLeft className="size-3.5" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {topics.length === 0 ? (
        <p className="glass rounded-3xl p-8 text-center text-sm text-muted-foreground">
          {t(appConfig.contentMode === "production" ? "firstAid.noPublishedTopics" : "firstAid.noResults")}
        </p>
      ) : list.length === 0 ? (
        <p className="glass rounded-3xl p-8 text-center text-sm text-muted-foreground">{t("firstAid.noResults")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((topic) => <FirstAidCard key={topic.id} topic={topic} />)}
        </div>
      )}
    </div>
  );
}
