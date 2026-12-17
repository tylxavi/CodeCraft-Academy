/*
# Instructor admin functions (server-enforced, role-checked)

1. New Functions (all SECURITY DEFINER, authenticated-only)
- `is_instructor()` — true when the caller's profile row has role = 'instructor'.
- `become_instructor_if_first()` — lets the FIRST registered user claim the instructor role (platform owner bootstrap). No-ops when any profile already exists.
- `admin_metrics()` — returns platform-wide revenue/order/learner counts for the dashboard. Only callable by instructors.
- `admin_list_submissions()` — all student submissions with learner email and lesson title, for the review queue.
- `admin_review_submission(p_id uuid, p_feedback text)` — mark a submission reviewed with feedback.
- `admin_upsert_lesson(...)` — create or update a lesson (admin authoring).
- `admin_update_course_price(p_course_id uuid, p_price_cents int, p_is_free boolean)` — manage pricing.
- `admin_list_bookings()` — mentorship bookings with learner email and slot time.

2. Security
- Every admin function checks is_instructor() internally and returns NULL/raises when the caller is not an instructor.
- EXECUTE revoked from PUBLIC and anon; granted to authenticated only.
- No new tables; no policy changes. Client-side admin UI must use these RPCs, not direct table writes (catalog tables have no client write grants).
*/

CREATE OR REPLACE FUNCTION is_instructor()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'instructor'
  );
$$;

CREATE OR REPLACE FUNCTION become_instructor_if_first()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_count int;
BEGIN
  SELECT COUNT(*) INTO profile_count FROM profiles;
  IF profile_count > 1 THEN
    RETURN false;
  END IF;
  UPDATE profiles SET role = 'instructor' WHERE id = auth.uid();
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION admin_metrics()
RETURNS TABLE (
  total_revenue bigint,
  paid_orders bigint,
  total_learners bigint,
  active_subscriptions bigint,
  mentorship_revenue bigint,
  pending_reviews bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT COALESCE(SUM(amount_cents), 0) FROM orders WHERE status = 'paid'),
    (SELECT COUNT(*) FROM orders WHERE status = 'paid'),
    (SELECT COUNT(*) FROM profiles WHERE role = 'student'),
    (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND current_period_end > now()),
    (SELECT COALESCE(SUM(amount_cents), 0) FROM orders WHERE status = 'paid' AND kind = 'mentorship'),
    (SELECT COUNT(*) FROM submissions WHERE status = 'pending')
  WHERE is_instructor();
$$;

CREATE OR REPLACE FUNCTION admin_list_submissions()
RETURNS TABLE (
  id uuid,
  learner text,
  lesson_title text,
  code text,
  notes text,
  status text,
  feedback text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id,
    COALESCE(p.display_name, 'Student') || ' · ' || COALESCE(u.email, ''),
    l.title,
    s.code,
    s.notes,
    s.status,
    s.feedback,
    s.created_at
  FROM submissions s
  JOIN lessons l ON l.id = s.lesson_id
  LEFT JOIN profiles p ON p.id = s.user_id
  LEFT JOIN auth.users u ON u.id = s.user_id
  WHERE is_instructor()
  ORDER BY s.created_at DESC
  LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION admin_review_submission(p_id uuid, p_feedback text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_instructor() THEN
    RETURN false;
  END IF;
  UPDATE submissions
  SET status = 'reviewed', feedback = p_feedback
  WHERE id = p_id;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION admin_upsert_lesson(
  p_id uuid,
  p_course_id uuid,
  p_slug text,
  p_title text,
  p_lesson_kind text,
  p_est_minutes int,
  p_is_free_preview boolean,
  p_content text,
  p_starter_code text,
  p_language text,
  p_published boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT is_instructor() THEN
    RETURN NULL;
  END IF;
  IF p_id IS NOT NULL THEN
    UPDATE lessons SET
      title = p_title,
      lesson_kind = p_lesson_kind,
      est_minutes = p_est_minutes,
      is_free_preview = p_is_free_preview,
      content = p_content,
      starter_code = p_starter_code,
      language = p_language,
      published = p_published
    WHERE id = p_id;
    RETURN p_id;
  END IF;
  INSERT INTO lessons (course_id, slug, title, lesson_kind, est_minutes, is_free_preview, content, starter_code, language, published)
  VALUES (p_course_id, p_slug, p_title, p_lesson_kind, p_est_minutes, p_is_free_preview, p_content, p_starter_code, p_language, p_published)
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION admin_update_course_price(p_course_id uuid, p_price_cents int, p_is_free boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_instructor() THEN
    RETURN false;
  END IF;
  UPDATE courses SET price_cents = p_price_cents, is_free = p_is_free WHERE id = p_course_id;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION admin_list_bookings()
RETURNS TABLE (
  id uuid,
  learner text,
  topic text,
  starts_at timestamptz,
  focus text,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    b.id,
    COALESCE(p.display_name, 'Student') || ' · ' || COALESCE(u.email, ''),
    b.topic,
    ms.starts_at,
    ms.focus,
    b.status
  FROM mentor_bookings b
  JOIN mentor_slots ms ON ms.id = b.slot_id
  LEFT JOIN profiles p ON p.id = b.user_id
  LEFT JOIN auth.users u ON u.id = b.user_id
  WHERE is_instructor()
  ORDER BY ms.starts_at;
$$;

REVOKE EXECUTE ON FUNCTION is_instructor() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION become_instructor_if_first() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_metrics() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_list_submissions() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_review_submission(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_upsert_lesson(uuid, uuid, text, text, text, int, boolean, text, text, text, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_update_course_price(uuid, int, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION admin_list_bookings() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION is_instructor() TO authenticated;
GRANT EXECUTE ON FUNCTION become_instructor_if_first() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_metrics() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_list_submissions() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_review_submission(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_upsert_lesson(uuid, uuid, text, text, text, int, boolean, text, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_update_course_price(uuid, int, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_list_bookings() TO authenticated;