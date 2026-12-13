import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  new URL("../../drizzle/migrations/0002_fix_selected_content_security.sql", import.meta.url),
  "utf8",
);
const publication = migration.split("$function$;")[0] ?? "";

describe("selected content access safeguards", () => {
  it("publishes only through fixed statements after checking admin and approval", () => {
    expect(publication).not.toMatch(/\bexecute\b/i);
    expect(publication).toContain("uid IS NULL OR NOT public.has_any_role(uid, ARRAY['admin','super_admin'])");
    expect(publication).toContain("IF v.status <> 'approved'");
    expect(publication).toContain("ELSE RAISE EXCEPTION 'UNSUPPORTED_ENTITY'");
    expect(publication.match(/UPDATE public\.(?!content_versions)\w+ t SET/g)).toHaveLength(10);
    expect(publication).toContain("IF affected <> 1 THEN RAISE EXCEPTION 'NOT_FOUND'");
    expect(publication).toContain("INSERT INTO public.audit_logs");
    expect(migration).toContain("IF NOT blocked THEN RAISE EXCEPTION 'Non-admin publication was not blocked'");
  });

  it("requires active symptom links and visible active parents", () => {
    const policy = migration.split('ALTER POLICY "public read" ON public.condition_symptoms')[1]?.split('ALTER POLICY "public read" ON public.first_aid_topics')[0];
    expect(policy).toContain("is_active AND (NOT is_demo OR public.content_visible('draft',true))");
    expect(policy).toContain("c.is_active AND public.content_visible(c.review_status::text,c.is_demo)");
    expect(policy).toContain("s.is_active AND public.content_visible(s.review_status::text,s.is_demo)");
    expect(policy).toContain("public.is_staff((SELECT auth.uid()))");
  });

  it("keeps inactive and draft first-aid topics behind staff access", () => {
    const policy = migration.split('ALTER POLICY "public read" ON public.first_aid_topics')[1]?.split('ALTER POLICY "public read releases"')[0];
    expect(policy).toContain("TO anon USING");
    expect(policy).toContain("is_active AND public.content_visible(review_status::text,false)");
    expect(policy).toContain("public.is_staff((SELECT auth.uid()))");
    expect(migration).toContain("RAISE EXCEPTION 'Anonymous draft topic disclosure'");
  });

  it("requires a released date and enforces demo visibility for the public", () => {
    const policy = migration.split('ALTER POLICY "public read releases"')[1]?.split('-- Only the explicit public')[0];
    expect(policy).toContain("published_at <= now() AND (NOT is_demo OR public.content_visible('draft',is_demo))");
    expect(policy).toContain("public.is_staff((SELECT auth.uid()))");
    expect(migration).toContain("RAISE EXCEPTION 'Non-staff release disclosure'");
  });

  it("allowlists the public setting and retains super-admin writes", () => {
    expect(migration).toContain('ALTER POLICY "settings readable" ON public.app_settings TO anon USING (key = \'content_mode\')');
    for (const command of ["INSERT", "UPDATE", "DELETE"]) {
      expect(migration).toContain(`ON public.app_settings FOR ${command} TO authenticated`);
    }
    expect(migration).toContain("key = 'content_mode' OR (SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin']))");
    expect(migration).toContain("RAISE EXCEPTION 'Anonymous settings disclosure'");
    expect(migration).toContain("RAISE EXCEPTION 'Non-admin settings disclosure'");
  });
});