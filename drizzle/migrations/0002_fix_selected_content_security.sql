-- Only the five selected security findings: no other policies or functions change.
-- Keep admin publication, but never interpret stored values as SQL identifiers.
CREATE OR REPLACE FUNCTION public.publish_content_version(_version_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  v public.content_versions;
  new_version integer;
  uid uuid := auth.uid();
  affected integer;
BEGIN
  IF uid IS NULL OR NOT public.has_any_role(uid, ARRAY['admin','super_admin']) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v FROM public.content_versions WHERE id = _version_id FOR UPDATE;
  IF v.id IS NULL THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF v.status <> 'approved' THEN RAISE EXCEPTION 'NOT_APPROVED'; END IF;
  IF coalesce((v.snapshot->>'is_demo')::boolean,false) THEN RAISE EXCEPTION 'DEMO_NOT_APPROVABLE'; END IF;
  IF jsonb_typeof(v.snapshot) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'INVALID_SNAPSHOT'; END IF;
  SELECT coalesce(max(version),0)+1 INTO new_version FROM public.content_versions
    WHERE entity_type = v.entity_type AND entity_id = v.entity_id AND status = 'published';
  PERFORM set_config('app.bypass_guard', 'on', true);
  CASE v.entity_type
    WHEN 'conditions' THEN
      UPDATE public.conditions t SET
      code = p.code,
      name_ar = p.name_ar,
      name_en = p.name_en,
      summary_ar = p.summary_ar,
      summary_en = p.summary_en,
      when_to_seek_care_ar = p.when_to_seek_care_ar,
      category = p.category,
      specialty = p.specialty,
      care_level = p.care_level,
      is_active = p.is_active,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      last_medical_review_at = p.last_medical_review_at,
      submitted_at = p.submitted_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.conditions,
        (SELECT to_jsonb(current_row) FROM public.conditions current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'first_aid_sections' THEN
      UPDATE public.first_aid_sections t SET
      topic_id = p.topic_id,
      section_type = p.section_type,
      title_ar = p.title_ar,
      content_ar = p.content_ar,
      sort_order = p.sort_order,
      title_en = p.title_en,
      content_en = p.content_en,
      submitted_at = p.submitted_at,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.first_aid_sections,
        (SELECT to_jsonb(current_row) FROM public.first_aid_sections current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'first_aid_topics' THEN
      UPDATE public.first_aid_topics t SET
      code = p.code,
      title_ar = p.title_ar,
      title_en = p.title_en,
      summary_ar = p.summary_ar,
      summary_en = p.summary_en,
      category = p.category,
      icon = p.icon,
      priority = p.priority,
      is_critical = p.is_critical,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      last_reviewed_at = p.last_reviewed_at,
      is_active = p.is_active,
      submitted_at = p.submitted_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.first_aid_topics,
        (SELECT to_jsonb(current_row) FROM public.first_aid_topics current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'measurement_knowledge_articles' THEN
      UPDATE public.measurement_knowledge_articles t SET
      measurement_type_id = p.measurement_type_id,
      code = p.code,
      audience = p.audience,
      title_ar = p.title_ar,
      title_en = p.title_en,
      summary_ar = p.summary_ar,
      summary_en = p.summary_en,
      is_active = p.is_active,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      last_medical_review_at = p.last_medical_review_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      submitted_at = p.submitted_at,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.measurement_knowledge_articles,
        (SELECT to_jsonb(current_row) FROM public.measurement_knowledge_articles current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'measurement_red_flags' THEN
      UPDATE public.measurement_red_flags t SET
      measurement_type_id = p.measurement_type_id,
      code = p.code,
      title_ar = p.title_ar,
      title_en = p.title_en,
      predicate = p.predicate,
      care_level = p.care_level,
      source_id = p.source_id,
      is_active = p.is_active,
      priority = p.priority,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      submitted_at = p.submitted_at,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.measurement_red_flags,
        (SELECT to_jsonb(current_row) FROM public.measurement_red_flags current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'measurement_reference_rules' THEN
      UPDATE public.measurement_reference_rules t SET
      measurement_type_id = p.measurement_type_id,
      code = p.code,
      label_ar = p.label_ar,
      label_en = p.label_en,
      interpretation_code = p.interpretation_code,
      predicate = p.predicate,
      care_level = p.care_level,
      source_id = p.source_id,
      is_active = p.is_active,
      priority = p.priority,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      submitted_at = p.submitted_at,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.measurement_reference_rules,
        (SELECT to_jsonb(current_row) FROM public.measurement_reference_rules current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'measurement_types' THEN
      UPDATE public.measurement_types t SET
      code = p.code,
      name_ar = p.name_ar,
      name_en = p.name_en,
      description_ar = p.description_ar,
      value_kind = p.value_kind,
      canonical_unit = p.canonical_unit,
      allowed_units = p.allowed_units,
      component_schema = p.component_schema,
      capture_context_schema = p.capture_context_schema,
      is_active = p.is_active,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      last_medical_review_at = p.last_medical_review_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      submitted_at = p.submitted_at,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.measurement_types,
        (SELECT to_jsonb(current_row) FROM public.measurement_types current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'questions' THEN
      UPDATE public.questions t SET
      code = p.code,
      question_ar = p.question_ar,
      question_en = p.question_en,
      question_type = p.question_type,
      category = p.category,
      is_active = p.is_active,
      sort_order = p.sort_order,
      submitted_at = p.submitted_at,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.questions,
        (SELECT to_jsonb(current_row) FROM public.questions current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'red_flags' THEN
      UPDATE public.red_flags t SET
      code = p.code,
      title_ar = p.title_ar,
      title_en = p.title_en,
      description_ar = p.description_ar,
      description_en = p.description_en,
      care_level = p.care_level,
      priority = p.priority,
      is_active = p.is_active,
      submitted_at = p.submitted_at,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.red_flags,
        (SELECT to_jsonb(current_row) FROM public.red_flags current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    WHEN 'symptoms' THEN
      UPDATE public.symptoms t SET
      code = p.code,
      name_ar = p.name_ar,
      name_en = p.name_en,
      description_ar = p.description_ar,
      description_en = p.description_en,
      category = p.category,
      body_system = p.body_system,
      is_active = p.is_active,
      is_red_flag_candidate = p.is_red_flag_candidate,
      sort_order = p.sort_order,
      submitted_at = p.submitted_at,
      reviewed_by = p.reviewed_by,
      reviewed_at = p.reviewed_at,
      approved_by = p.approved_by,
      approved_at = p.approved_at,
      review_note = p.review_note,
      change_reason = p.change_reason,
      translation_status = p.translation_status,
      version = new_version, review_status = 'published', published_at = now(), published_by = uid
      FROM jsonb_populate_record(null::public.symptoms,
        (SELECT to_jsonb(current_row) FROM public.symptoms current_row WHERE current_row.id = v.entity_id) || v.snapshot) p
      WHERE t.id = v.entity_id;
    ELSE RAISE EXCEPTION 'UNSUPPORTED_ENTITY';
  END CASE;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  UPDATE public.content_versions SET status='published', version=new_version,
    published_by=uid, published_at=now() WHERE id=v.id;
  PERFORM set_config('app.bypass_guard', 'off', true);
  INSERT INTO public.audit_logs(actor_user_id,action,entity_type,entity_id,entity_version,metadata)
    VALUES(uid,'publish',v.entity_type,v.entity_id,new_version,
      jsonb_build_object('version_id',v.id,'reason',v.change_reason,'source_ids',to_jsonb(v.source_ids)));
  RETURN new_version;
END
$function$;
REVOKE EXECUTE ON FUNCTION public.publish_content_version(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_content_version(uuid) TO authenticated, service_role;

-- Staff can read inactive/draft content; public reads require visible active parents.
ALTER POLICY "public read" ON public.condition_symptoms TO anon USING (
  is_active AND (NOT is_demo OR public.content_visible('draft',true))
  AND EXISTS (SELECT 1 FROM public.conditions c WHERE c.id = condition_id
    AND c.is_active AND public.content_visible(c.review_status::text,c.is_demo))
  AND EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_id
    AND s.is_active AND public.content_visible(s.review_status::text,s.is_demo))
);
CREATE POLICY "signed in read" ON public.condition_symptoms FOR SELECT TO authenticated USING (
  (SELECT public.is_staff((SELECT auth.uid()))) OR (
    is_active AND (NOT is_demo OR public.content_visible('draft',true))
    AND EXISTS (SELECT 1 FROM public.conditions c WHERE c.id = condition_id
      AND c.is_active AND public.content_visible(c.review_status::text,c.is_demo))
    AND EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_id
      AND s.is_active AND public.content_visible(s.review_status::text,s.is_demo))
  )
);
ALTER POLICY "public read" ON public.first_aid_topics TO anon USING (
  is_active AND public.content_visible(review_status::text,false)
);
CREATE POLICY "signed in read" ON public.first_aid_topics FOR SELECT TO authenticated USING (
  (SELECT public.is_staff((SELECT auth.uid()))) OR
  (is_active AND public.content_visible(review_status::text,false))
);
ALTER POLICY "public read releases" ON public.knowledge_releases TO anon USING (
  published_at <= now() AND (NOT is_demo OR public.content_visible('draft',is_demo))
);
CREATE POLICY "signed in read releases" ON public.knowledge_releases FOR SELECT TO authenticated USING (
  (SELECT public.is_staff((SELECT auth.uid()))) OR
  (published_at <= now() AND (NOT is_demo OR public.content_visible('draft',is_demo)))
);
-- Only the explicit public content-mode flag is public; other settings stay privileged.
ALTER POLICY "settings readable" ON public.app_settings TO anon USING (key = 'content_mode');
ALTER POLICY "super admin writes settings" ON public.app_settings TO authenticated;
-- Split ALL to avoid overlapping permissive SELECT policies without changing writes.
DROP POLICY "super admin writes settings" ON public.app_settings;
CREATE POLICY "signed in settings read" ON public.app_settings FOR SELECT TO authenticated USING (
  key = 'content_mode' OR (SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin']))
);
CREATE POLICY "super admin insert settings" ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin'])));
CREATE POLICY "super admin update settings" ON public.app_settings FOR UPDATE TO authenticated
  USING ((SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin'])))
  WITH CHECK ((SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin'])));
CREATE POLICY "super admin delete settings" ON public.app_settings FOR DELETE TO authenticated
  USING ((SELECT public.has_any_role((SELECT auth.uid()),ARRAY['super_admin'])));

-- Read-only regression checks run as real Data API roles, not as the owner.
DO $tests$
DECLARE blocked boolean := false;
BEGIN
  IF pg_get_functiondef('public.publish_content_version(uuid)'::regprocedure) ~* '\mEXECUTE\M' THEN
    RAISE EXCEPTION 'Publication must not execute dynamic commands';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public'
    AND tablename IN ('condition_symptoms','first_aid_topics','knowledge_releases','app_settings')
    AND cmd IN ('SELECT','ALL') AND qual = 'true') THEN
    RAISE EXCEPTION 'Unconditional public read policy remains';
  END IF;
  PERFORM set_config('request.jwt.claims','{}',true);
  PERFORM set_config('request.jwt.claim.sub','',true);
  EXECUTE 'SET LOCAL ROLE anon';
  IF EXISTS (SELECT 1 FROM public.app_settings WHERE key <> 'content_mode') THEN
    RAISE EXCEPTION 'Anonymous settings disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.first_aid_topics WHERE NOT is_active OR review_status::text <> 'published') THEN
    RAISE EXCEPTION 'Anonymous draft topic disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.condition_symptoms WHERE NOT is_active) THEN
    RAISE EXCEPTION 'Anonymous inactive link disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.knowledge_releases WHERE published_at > now()
    OR (is_demo AND NOT public.content_visible('draft',is_demo))) THEN
    RAISE EXCEPTION 'Anonymous release disclosure';
  END IF;
  BEGIN
    PERFORM public.publish_content_version('00000000-0000-4000-8000-000000000000'::uuid);
  EXCEPTION WHEN insufficient_privilege THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Anonymous publication was not blocked'; END IF;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}',true);
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000000',true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF EXISTS (SELECT 1 FROM public.app_settings WHERE key <> 'content_mode') THEN
    RAISE EXCEPTION 'Non-admin settings disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.first_aid_topics WHERE NOT is_active OR review_status::text <> 'published') THEN
    RAISE EXCEPTION 'Non-staff draft topic disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.condition_symptoms WHERE NOT is_active) THEN
    RAISE EXCEPTION 'Non-staff inactive link disclosure';
  END IF;
  IF EXISTS (SELECT 1 FROM public.knowledge_releases WHERE published_at > now()
    OR (is_demo AND NOT public.content_visible('draft',is_demo))) THEN
    RAISE EXCEPTION 'Non-staff release disclosure';
  END IF;
  blocked := false;
  BEGIN
    PERFORM public.publish_content_version('00000000-0000-4000-8000-000000000000'::uuid);
  EXCEPTION WHEN insufficient_privilege THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Non-admin publication was not blocked'; END IF;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claims','{}',true);
  PERFORM set_config('request.jwt.claim.sub','',true);
END
$tests$;
