# Project memory

## Product intent & audience

- **CodeCraft Academy**: commercial coding-education platform monetizing the owner's expertise, from beginner front-end to advanced full-stack.
- Audience: aspiring developers, students, career switchers seeking structured tracks, hands-on practice, mentorship.
- Core product: track/course catalog with free previews + paid tiers; interactive split-screen lesson player (tutorial + live browser code sandbox for HTML/CSS, JS, React, SQL); quizzes; progress tracking; auto-issued printable certificates with serial numbers on track completion; paid 1-on-1 mentorship booking.
- Monetization: per-course purchases, monthly/annual all-access subscriptions, pay-per-session mentorship. Checkout supports card, Paystack, Flutterwave; still in **test mode** recording orders — user reports having logged into their Stripe account, but no Stripe key is connected to the project yet.

## Brand personality & voice

- Developer-focused, modern EdTech brand; encouraging and structured, oriented toward career outcomes.
- Instructor-first admin experience: clean, practical, revenue-oriented.

## Visual design & UX direction

- Sleek developer-focused UI with dark/light mode toggle (theme context in place).
- Tailwind CSS, lucide-react icons, `@/` path alias per `.bolt/prompt`; no extra UI/icon packages installed.
- Dedicated full-page auth views: `#/signin` and `#/signup` with cross-links, replacing modal popups; sign-in redirects to dashboard.
- Key patterns: split-screen lesson layout (content left, sandbox right, Run button), sticky purchase cards, progress bars (overall + per course), search/filter bar on catalog (level + track filters), tabbed admin dashboard (revenue, authoring, pricing, code-review queue, mentorship bookings).
- Hash-based lightweight router (`#/admin`, `#/signin`, etc.); shared header/footer layout; landing page hero with live-code demo.
- Header adapts to auth state: signed-out shows Sign in / Start learning; signed-in shows Dashboard/Admin + sign-out.
- Interactions: instant quiz grading with state reset between lessons; "mark complete" and "submit for review" lesson actions; printable certificate view.
- Supabase client + auth context (email/password auth); instructor role gated via security-definer DB functions.

## Decisions, constraints & rationale

- Stack: Vite + React with Tailwind; Supabase (Postgres) for data, auth, and storage of progress/payments; client-side sandboxed code runner instead of Judge0.
- Payment records stored locally in test mode until Stripe key is available; schema and checkout flow already support gateway options (card/Paystack/Flutterwave).
- First registered account can claim instructor access with one click (ownership bootstrap) — user should do this first.
- Linter warnings on security-definer admin functions are expected/by design.
- Lesson authoring supports markdown content, starter code, and free-preview flags.
- Fixed during build: automatic certificate issuance on track completion; quiz-state reset between lessons; auth moved to dedicated pages at user request.

## Open questions & assumptions

- Stripe key still not connected despite user logging into Stripe account — flipping checkout to live Stripe processing is the next queued step.
- Paystack/Flutterwave are UI options only; actual gateway integration status unconfirmed.
- Instructor role claiming flow is a stopgap; long-term admin management approach undecided.
- Assumed single-instructor model; multi-instructor support not addressed.
- Certificate verification/serial-number lookup UX beyond print view not yet specified.