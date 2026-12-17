import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// When the database isn't connected yet (missing env values), createClient would
// throw at import time and blank the whole app. Use a stand-in URL instead so the
// app still renders; queries fail gracefully and pages show their error states.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://not-connected.supabase.co',
  supabaseAnonKey || 'not-connected',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

export type Profile = {
  id: string;
  display_name: string;
  role: 'student' | 'instructor';
  created_at: string;
};

export type Track = {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  icon: string;
  color: string;
  sort_order: number;
};

export type Course = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  price_cents: number;
  is_free: boolean;
  hero_image_url: string;
  published: boolean;
  sort_order: number;
  track_id: string;
};

export type Lesson = {
  id: string;
  slug: string;
  title: string;
  lesson_kind: 'text' | 'video' | 'lab' | 'quiz';
  est_minutes: number;
  is_free_preview: boolean;
  sort_order: number;
  content: string;
  starter_code: string;
  solution_code: string;
  language: string;
  quiz: QuizQuestion[];
  published: boolean;
  course_id: string;
};

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
};

export type Order = {
  id: string;
  kind: 'course' | 'subscription' | 'mentorship';
  amount_cents: number;
  currency: string;
  status: 'pending' | 'paid' | 'refunded' | 'canceled';
  provider: string;
  course_id: string | null;
  plan: string | null;
  created_at: string;
  paid_at: string | null;
};

export type Certificate = {
  id: string;
  serial: string;
  track_id: string;
  issued_at: string;
};

export type MentorSlot = {
  id: string;
  starts_at: string;
  duration_minutes: number;
  price_cents: number;
  focus: string;
  is_booked: boolean;
};

export type Booking = {
  id: string;
  slot_id: string;
  topic: string;
  status: 'pending' | 'confirmed' | 'completed' | 'canceled';
  created_at: string;
};

export type Submission = {
  id: string;
  lesson_id: string;
  code: string;
  notes: string;
  status: 'pending' | 'reviewed' | 'returned';
  feedback: string;
  created_at: string;
};

export const formatPrice = (cents: number, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
