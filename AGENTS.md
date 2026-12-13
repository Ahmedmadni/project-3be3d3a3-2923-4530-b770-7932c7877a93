<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Content publication uses fixed SQL branches for governed entity types, with database admin/approval checks and audit; public reference reads follow content visibility and settings use an explicit public-key allowlist to prevent privilege bypass and draft disclosure.
- Domain types live in src/types/medical.ts; mock data in src/data/* — never inline data in components (swap to DB later).
- Emergency numbers and locale/dir only in src/config/app.ts — single source for future settings/DB.
- Triage goes through RedFlagEngine (src/lib/red-flag-engine.ts); emergency always bypasses results.
- Health UI components in src/components/health/; colors only via tokens in src/styles.css.
- Curated page imagery lives in src/assets; use PageVisualHeader for consistent responsive page introductions.
- Pregnancy dating is deterministic date-only logic; clinician dating takes precedence, personal records use owner-scoped Cloud tables, and guest tracking stays temporary without local health storage.
- Pregnancy date personalization uses a shared form with a live deterministic preview; optional reported conception dates are informational only, and gestational age refreshes on calendar-day changes and app resume without rewriting stored dates.
- Pregnancy education uses sourced structured guidance with ongoing versus stage-specific scope; trimester filters never remove throughout-pregnancy precautions, and months are approximate labels rather than dating rules.
- Pregnancy education uses a shared tabbed module with sourced developmental windows and distinct emergency/immediate/same-day warnings, so educational browsing never delays urgent care.
- Specialist pregnancy education remains source-linked discussion tables, not personal risk scoring or treatment; medicine classifications require professional review and search preserves stage filtering.
- Phone installation is manifest-only; the existing /sw.js registration remains a messaging-only worker to preserve push subscriptions, with no fetch interception and only app-owned stale-cache cleanup to prevent mixed React modules.
- While Cloud reminder integration is unavailable, pregnancy appointments use an isolated in-memory planner cleared on identity changes; proposed reminder times never imply persistence or notification delivery, preserving privacy without local health storage.
