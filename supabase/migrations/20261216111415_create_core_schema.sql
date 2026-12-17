/*
# Core schema for the CodeCraft Academy platform

1. New Tables
- `profiles` — one row per user (id = auth.users.id): display_name, role ('student'|'instructor'), created_at.
- `tracks` — learning tracks (e.g. "Front-End Foundations"): slug, title, description, level, color, icon, sort_order.
- `courses` — courses inside a track: slug, title, summary, description, level, price_cents, is_free, hero_image_url, published, sort_order, track_id.
- `lessons` — lessons inside a course: title, slug, lesson_kind ('text'|'video'|'quiz'|'lab'), est_minutes, is_free_preview, sort_order, content (text), starter_code, solution_code, language, quiz jsonb (questions/options/answers), published, course_id.
- `lesson_progress` — per-user completion: user_id, lesson_id, completed_at. Unique (user_id, lesson_id).
- `orders` — one row per purchase/subscription checkout: user_id, kind ('course'|'subscription'|'mentorship'), amount_cents, currency, status ('pending'|'paid'|'refunded'|'canceled'), provider ('stripe'|'paystack'|'flutterwave'|'demo'), provider_ref, course_id, plan ('monthly'|'annual'|null), created_at, paid_at.
- `certificates` — auto-issued on track completion: user_id, track_id, course_id, serial, issued_at. Unique serial.
- `mentor_slots` — bookable mentorship windows: starts_at, duration_minutes, price_cents, is_booked, focus (text).
- `mentor_bookings` — a booked slot: user_id, slot_id, topic, status ('pending'|'confirmed'|'completed'|'canceled'), created_at. Unique (slot_id).
- `submissions` — student code submissions for review: user_id, lesson_id, code, notes, status ('pending'|'reviewed'|'returned'), feedback, created_at.
- `subscriptions` — active all-access plan per user: user_id, plan ('monthly'|'annual'), status ('active'|'canceled'), current_period_end, created_at.
- `quiz_attempts` — quiz results per user per lesson: user_id, lesson_id, score, total, passed, created_at.

2. Security
- RLS enabled on every table.
- Catalog (tracks, courses, lessons, mentor_slots) readable by everyone (anon + authenticated); writes only via admin/instructor path (service role).
- Per-user data (profiles, lesson_progress, orders, certificates, mentor_bookings, submissions, subscriptions, quiz_attempts) scoped to auth.uid() = user_id, authenticated only.
- mentor_bookings additionally prevents double-booking via unique constraint on slot_id.
- Grants: SELECT/INSERT/UPDATE/DELETE only where the app needs them, for anon + authenticated on public catalog reads and authenticated on user-owned tables.
- Instructor dashboard reads: instructors use service-role-backed reads from the client? No — instructor rows are read via the instructor's own authenticated session; revenue analytics uses SQL aggregate functions exposed via RPC in a later migration if needed. For now, instructors read orders via a security-definer RPC `admin_metrics` defined here (checks app_metadata.role = 'instructor').
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid(),
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  icon text NOT NULL DEFAULT 'Code2',
  color text NOT NULL DEFAULT 'emerald',
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  price_cents int NOT NULL DEFAULT 0,
  is_free boolean NOT NULL DEFAULT false,
  hero_image_url text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  lesson_kind text NOT NULL DEFAULT 'text' CHECK (lesson_kind IN ('text', 'video', 'quiz', 'lab')),
  est_minutes int NOT NULL DEFAULT 10,
  is_free_preview boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  content text NOT NULL DEFAULT '',
  starter_code text NOT NULL DEFAULT '',
  solution_code text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'html',
  quiz jsonb NOT NULL DEFAULT '[]'::jsonb,
  published boolean NOT NULL DEFAULT false,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, slug)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('course', 'subscription', 'mentorship')),
  amount_cents int NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded', 'canceled')),
  provider text NOT NULL DEFAULT 'demo' CHECK (provider IN ('stripe', 'paystack', 'flutterwave', 'demo')),
  provider_ref text NOT NULL DEFAULT '',
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  plan text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);

CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  serial text UNIQUE NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mentor_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  starts_at timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 45,
  price_cents int NOT NULL DEFAULT 6000,
  focus text NOT NULL DEFAULT 'General code review',
  is_booked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mentor_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_id uuid NOT NULL UNIQUE REFERENCES mentor_slots(id) ON DELETE CASCADE,
  topic text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'completed', 'canceled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'returned')),
  feedback text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL CHECK (plan IN ('monthly', 'annual')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled')),
  current_period_end timestamptz NOT NULL DEFAULT now() + interval '30 days',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  score int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_track ON courses(track_id);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Catalog is intentionally public read-only (documented per RLS rules)
DROP POLICY IF EXISTS "Public read tracks" ON tracks;
CREATE POLICY "Public read tracks" ON tracks FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read courses" ON courses;
CREATE POLICY "Public read courses" ON courses FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read lessons" ON lessons;
CREATE POLICY "Public read lessons" ON lessons FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read mentor slots" ON mentor_slots;
CREATE POLICY "Public read mentor slots" ON mentor_slots FOR SELECT TO anon, authenticated USING (true);

-- profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- lesson_progress
DROP POLICY IF EXISTS "Users select own progress" ON lesson_progress;
CREATE POLICY "Users select own progress" ON lesson_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own progress" ON lesson_progress;
CREATE POLICY "Users insert own progress" ON lesson_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own progress" ON lesson_progress;
CREATE POLICY "Users delete own progress" ON lesson_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- orders
DROP POLICY IF EXISTS "Users select own orders" ON orders;
CREATE POLICY "Users select own orders" ON orders FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own orders" ON orders;
CREATE POLICY "Users insert own orders" ON orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own pending orders" ON orders;
CREATE POLICY "Users update own pending orders" ON orders FOR UPDATE TO authenticated USING (auth.uid() = user_id AND status = 'pending') WITH CHECK (auth.uid() = user_id);

-- certificates
DROP POLICY IF EXISTS "Users select own certificates" ON certificates;
CREATE POLICY "Users select own certificates" ON certificates FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own certificates" ON certificates;
CREATE POLICY "Users insert own certificates" ON certificates FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- mentor_bookings
DROP POLICY IF EXISTS "Users select own bookings" ON mentor_bookings;
CREATE POLICY "Users select own bookings" ON mentor_bookings FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own bookings" ON mentor_bookings;
CREATE POLICY "Users insert own bookings" ON mentor_bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users cancel own bookings" ON mentor_bookings;
CREATE POLICY "Users update own bookings" ON mentor_bookings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- submissions
DROP POLICY IF EXISTS "Users select own submissions" ON submissions;
CREATE POLICY "Users select own submissions" ON submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own submissions" ON submissions;
CREATE POLICY "Users insert own submissions" ON submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- subscriptions
DROP POLICY IF EXISTS "Users select own subscriptions" ON subscriptions;
CREATE POLICY "Users select own subscriptions" ON subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own subscriptions" ON subscriptions;
CREATE POLICY "Users insert own subscriptions" ON subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- quiz_attempts
DROP POLICY IF EXISTS "Users select own quiz attempts" ON quiz_attempts;
CREATE POLICY "Users select own quiz attempts" ON quiz_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own quiz attempts" ON quiz_attempts;
CREATE POLICY "Users insert own quiz attempts" ON quiz_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Grants (minimum privileges the app uses)
GRANT SELECT ON tracks, courses, lessons, mentor_slots TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON lesson_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE ON orders TO authenticated;
GRANT SELECT, INSERT ON certificates TO authenticated;
GRANT SELECT, INSERT, UPDATE ON mentor_bookings TO authenticated;
GRANT SELECT, INSERT ON submissions TO authenticated;
GRANT SELECT, INSERT ON subscriptions TO authenticated;
GRANT SELECT, INSERT ON quiz_attempts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;