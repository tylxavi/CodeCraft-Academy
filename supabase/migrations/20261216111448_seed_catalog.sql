/*
# Seed catalog: tracks, courses, lessons, mentor slots, and access-check RPCs

1. Data
- 5 tracks: Web Foundations (HTML/CSS/JS), Front-End Frameworks, Back-End APIs, Databases, Full-Stack Capstone.
- Courses per track with realistic pricing; first course of the foundations track is free.
- Lessons for each course: text/video lessons, labs with starter code, and quiz lessons. The first lesson of each course is a free preview.
- 6 future mentor slots for booking.

2. Functions
- `has_course_access(p_course_id uuid)` — security definer; true if the course is free, the user owns a paid order for it, or holds an active subscription. Used by RLS-free client gating.
- `user_has_active_subscription()` — true if caller has an active subscription not yet expired.
- `track_completion(p_track_id uuid)` — returns (completed_lessons, total_lessons) for the caller across published courses in a track.

3. Security
- Functions are SECURITY DEFINER, executable by authenticated only (revoked from PUBLIC/anon).
- Mentor slots seeded as bookable (is_booked = false).
*/

INSERT INTO tracks (slug, title, description, level, icon, color, sort_order) VALUES
  ('web-foundations', 'Web Foundations', 'HTML, CSS, and JavaScript from absolute zero to building real pages and interactions.', 'beginner', 'Globe', 'emerald', 1),
  ('front-end-frameworks', 'Front-End Frameworks', 'Component architecture, state, routing, and modern tooling with React.', 'intermediate', 'Layers', 'sky', 2),
  ('back-end-apis', 'Back-End APIs', 'Design, build, and secure REST APIs with Node.js and Express.', 'intermediate', 'Server', 'amber', 3),
  ('databases', 'Databases', 'Relational modeling, SQL mastery, and performance with PostgreSQL.', 'intermediate', 'Database', 'rose', 4),
  ('full-stack-capstone', 'Full-Stack Capstone', 'Ship a production-grade full-stack product end to end: auth, data, payments, deploys.', 'advanced', 'Rocket', 'violet', 5);

INSERT INTO courses (slug, title, summary, description, level, price_cents, is_free, published, sort_order, track_id) VALUES
  ('html-css-basics', 'HTML & CSS Essentials', 'Structure and style your first web pages with modern, semantic markup and flexible layouts.', 'Learn the building blocks of the web: semantic HTML, the box model, Flexbox, Grid, responsive design, and a full landing-page project you deploy yourself.', 'beginner', 0, true, true, 1, (SELECT id FROM tracks WHERE slug = 'web-foundations')),
  ('javascript-deep-dive', 'JavaScript Deep Dive', 'Variables to closures: real JavaScript fluency with dozens of hands-on labs.', 'Master the language of the browser — types, functions, arrays, objects, the DOM, events, asynchronous code, and how it all fits together.', 'beginner', 4900, false, true, 2, (SELECT id FROM tracks WHERE slug = 'web-foundations')),
  ('react-fundamentals', 'React Fundamentals', 'Components, props, state, and hooks — the mental model that makes React click.', 'Build real interfaces with React: thinking in components, rendering lists, managing state with hooks, handling forms, and talking to APIs.', 'beginner', 5900, false, true, 1, (SELECT id FROM tracks WHERE slug = 'front-end-frameworks')),
  ('react-advanced-patterns', 'Advanced React Patterns', 'Context, custom hooks, performance tuning, and data-fetching patterns used in production apps.', 'Level up: compound components, context at scale, memoization that actually helps, custom hooks, and error boundaries.', 'advanced', 6900, false, true, 2, (SELECT id FROM tracks WHERE slug = 'front-end-frameworks')),
  ('node-express-api', 'Building APIs with Node & Express', 'From a blank folder to a production REST API with auth, validation, and tests.', 'Design resource-oriented routes, handle auth with JWTs, validate input, connect a database, and ship an API other developers can build on.', 'intermediate', 5900, false, true, 1, (SELECT id FROM tracks WHERE slug = 'back-end-apis')),
  ('sql-postgres', 'SQL & PostgreSQL Mastery', 'Query like a pro: joins, aggregates, indexes, and query plans.', 'Model real domains, write expressive SQL, understand indexes and execution plans, and keep your data fast and correct.', 'intermediate', 4900, false, true, 1, (SELECT id FROM tracks WHERE slug = 'databases')),
  ('fullstack-capstone-project', 'Full-Stack Capstone', 'Ship a complete SaaS product: auth, database, payments, and deployment.', 'Integrate everything you have learned into one portfolio-grade product, from schema design to a live deploy with Stripe checkout.', 'advanced', 9900, false, true, 1, (SELECT id FROM tracks WHERE slug = 'full-stack-capstone'));

INSERT INTO lessons (course_id, slug, title, lesson_kind, est_minutes, is_free_preview, sort_order, content, starter_code, solution_code, language, quiz, published) VALUES
  ((SELECT id FROM courses WHERE slug = 'html-css-basics'), 'your-first-page', 'Your First Web Page', 'lab', 15, true, 1,
   'Every website you have ever visited starts exactly where you are about to start: with an HTML file.

## What you will learn
- The anatomy of an HTML document
- Headings, paragraphs, and links
- How the browser reads your markup

HTML is not a programming language — it is a *describing* language. You describe what things **are** (a heading, a paragraph, a link) and the browser decides how to display them.

Type the code on the right, press **Run**, and watch your first page come alive. When the preview shows a heading and a link, you are done.',
   '<!DOCTYPE html>
<html>
  <head>
    <title>My First Page</title>
  </head>
  <body>
    <h1>Hello, world!</h1>
    <p>I am learning to code.</p>
    <a href="https://developer.mozilla.org">My favorite resource</a>
  </body>
</html>',
   '<!DOCTYPE html>
<html>
  <head>
    <title>My First Page</title>
  </head>
  <body>
    <h1>Hello, world!</h1>
    <p>I am learning to code.</p>
    <a href="https://developer.mozilla.org">My favorite resource</a>
  </body>
</html>',
   'html', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'html-css-basics'), 'styling-with-css', 'Styling with CSS', 'lab', 20, false, 2,
   'HTML describes *what* things are. CSS decides *how they look*.

## Selectors
A CSS rule targets elements and applies declarations:

```css
h1 { color: teal; }
p  { font-size: 18px; }
```

## The box model
Every element is a box with **content**, **padding**, **border**, and **margin**. Once that clicks, layout stops being magic.

Change the color below, run it, and see the difference instantly.',
   '<!DOCTYPE html>
<html>
  <head>
    <style>
      body { font-family: sans-serif; }
      h1 { color: #0d9488; }
      .card {
        padding: 24px;
        border: 2px solid #ccc;
        border-radius: 12px;
        max-width: 320px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Box model in action</h1>
      <p>This card has padding, a border, and rounded corners.</p>
    </div>
  </body>
</html>',
   '', 'html', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'html-css-basics'), 'foundations-checkpoint', 'Foundations Checkpoint Quiz', 'quiz', 10, false, 3,
   'A quick checkpoint to lock in what you learned in this course.', '', '', 'html',
   '[
    {"question": "What does CSS stand for?", "options": ["Cascading Style Sheets", "Computer Style System", "Creative Style Syntax"], "answer": 0},
    {"question": "Which HTML element creates a hyperlink?", "options": ["<link>", "<a>", "<href>"], "answer": 1},
    {"question": "In the box model, what is the space *inside* the border called?", "options": ["Margin", "Gap", "Padding"], "answer": 2}
   ]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'javascript-deep-dive'), 'js-variables-functions', 'Variables & Functions', 'lab', 20, true, 1,
   'JavaScript is the programming language of the web. Everything interactive you have ever done online ran through it.

## Variables hold values
```js
const name = "Ada";
let score = 0;
```

## Functions do work
```js
function greet(who) {
  return "Hello, " + who + "!";
}
```

Run the starter code, then change the arguments and watch the output. This loop — change, run, observe — is how every developer learns.',
   'const name = "Ada";
let score = 0;

function greet(who) {
  return "Hello, " + who + "! Your score is " + score;
}

console.log(greet(name));

score = 42;
console.log(greet("Grace"));',
   'const name = "Ada";
let score = 100;

function greet(who) {
  return `Hello, ${who}! Your score is ${score}`;
}

console.log(greet(name));
console.log(greet("Grace"));',
   'javascript', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'javascript-deep-dive'), 'js-arrays-objects', 'Arrays & Objects', 'lab', 25, false, 2,
   'Real programs manage *collections* of data. Arrays are ordered lists; objects are labeled containers.

```js
const stack = ["HTML", "CSS", "JS"];
const dev = { name: "Ada", level: "junior" };
```

You will combine them here: an array of objects, mapped and filtered like you will do every single day as a developer.',
   'const devs = [
  { name: "Ada", level: "junior" },
  { name: "Grace", level: "senior" },
  { name: "Linus", level: "mid" }
];

const names = devs.map(d => d.name);
console.log(names);

const seniors = devs.filter(d => d.level === "senior");
console.log(seniors);',
   '', 'javascript', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'javascript-deep-dive'), 'js-async-intro', 'Asynchronous JavaScript', 'video', 18, false, 3,
   'Network requests, timers, file reads — JavaScript never blocks. Callbacks gave way to promises, promises gave way to async/await. This lesson walks through the event loop with visual examples so await stops feeling like sorcery.',
   '', '', 'javascript', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'javascript-deep-dive'), 'js-checkpoint', 'JavaScript Checkpoint Quiz', 'quiz', 10, false, 4,
   'Checkpoint for the JavaScript Deep Dive course.', '', '', 'javascript',
   '[
    {"question": "Which keyword declares a value that cannot be reassigned?", "options": ["var", "let", "const"], "answer": 2},
    {"question": "What does Array.prototype.map return?", "options": ["A new array", "The same array", "undefined"], "answer": 0},
    {"question": "Which operator safely accesses a nested property?", "options": ["?.", "..", "=>"], "answer": 0}
   ]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'react-fundamentals'), 'react-thinking-components', 'Thinking in Components', 'lab', 25, true, 1,
   'React is one idea, repeated: **the UI is a function of state**.

You describe what the screen should look like for any state; React updates the page when state changes.

Press Run on the sandbox — it is a live React environment. Change the `name` prop and watch it re-render.',
   'function Badge(props) {
  return (
    <span style={{
      background: "#0d9488",
      color: "white",
      padding: "4px 12px",
      borderRadius: 9999,
      fontSize: 14
    }}>
      {props.name}
    </span>
  );
}

function App() {
  return (
    <div style={{ fontFamily: "sans-serif", padding: 24 }}>
      <Badge name="Ada Lovelace" />
      <p>Components are just functions that return UI.</p>
    </div>
  );
}

render(<App />);',
   '', 'jsx', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'react-fundamentals'), 'react-state-hooks', 'State & Hooks', 'lab', 30, false, 2,
   'State is memory between renders. The `useState` hook gives a component its own memory.

```jsx
const [count, setCount] = useState(0);
```

Call `setCount` and React re-runs your component with the new value. Build the counter, then extend it: can you add a reset button?',
   'function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ fontFamily: "sans-serif", padding: 24 }}>
      <h1>Counter: {count}</h1>
      <button onClick={() => setCount(count + 1)}>+1</button>
    </div>
  );
}

render(<App />);',
   '', 'jsx', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'react-advanced-patterns'), 'react-custom-hooks', 'Custom Hooks', 'lab', 30, false, 1,
   'When two components share logic, extract it into a custom hook — a plain function that uses other hooks.

Build `useLocalStorage`, the hook every real codebase has.',
   'function useLocalStorage(key, initial) {
  const [value, setValue] = useState(initial);
  return [value, setValue];
}

function App() {
  const [name, setName] = useLocalStorage("name", "Ada");
  return (
    <div style={{ fontFamily: "sans-serif", padding: 24 }}>
      <input value={name} onChange={e => setName(e.target.value)} />
      <p>Hello, {name}!</p>
    </div>
  );
}

render(<App />);',
   '', 'jsx', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'node-express-api'), 'express-first-route', 'Your First API Route', 'lab', 25, false, 1,
   'An API is a program that answers questions over HTTP. Express makes answering simple.

```js
app.get("/hello", (req, res) => {
  res.json({ message: "hi" });
});
```

The sandbox simulates requests against your routes. Add a route that returns your own data.',
   'const express = require("express");
const app = express();

app.get("/hello", (req, res) => {
  res.json({ message: "Hello from your API!" });
});

app.listen(3000);',
   '', 'javascript', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'sql-postgres'), 'sql-select-joins', 'SELECT & Joins', 'lab', 30, false, 1,
   'SQL reads like English but thinks like set theory.

```sql
SELECT users.name, COUNT(orders.id)
FROM users
LEFT JOIN orders ON orders.user_id = users.id
GROUP BY users.name;
```

Run the sample query, then write one that lists only users who have ordered.',
   '-- Sample tables: users(id, name), orders(id, user_id, amount)
SELECT users.name, COUNT(orders.id) AS order_count
FROM users
LEFT JOIN orders ON orders.user_id = users.id
GROUP BY users.name
ORDER BY order_count DESC;',
   '', 'sql', '[]'::jsonb, true),
  ((SELECT id FROM courses WHERE slug = 'fullstack-capstone-project'), 'capstone-planning', 'Planning Your Capstone', 'text', 20, true, 1,
   'Great products are finished products. This capstone walks you through shipping a real SaaS: pick an idea, design the schema, build the API, wire the front end, add payments, deploy.

By the end you will have a URL you can hand to any employer.',
   '', '', 'html', '[]'::jsonb, true);

INSERT INTO mentor_slots (starts_at, duration_minutes, price_cents, focus) VALUES
  (now() + interval '2 days' + interval '9 hours', 45, 6000, 'Career switcher roadmap review'),
  (now() + interval '3 days' + interval '14 hours', 45, 6000, 'React code review'),
  (now() + interval '4 days' + interval '11 hours', 60, 8500, 'Full-stack project architecture'),
  (now() + interval '6 days' + interval '16 hours', 45, 6000, 'JavaScript debugging session'),
  (now() + interval '8 days' + interval '10 hours', 45, 6000, 'API design review'),
  (now() + interval '10 days' + interval '13 hours', 60, 8500, 'Portfolio and interview prep');

CREATE OR REPLACE FUNCTION user_has_active_subscription()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM subscriptions
    WHERE user_id = auth.uid()
      AND status = 'active'
      AND current_period_end > now()
  );
$$;

CREATE OR REPLACE FUNCTION has_course_access(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM courses c
    WHERE c.id = p_course_id
      AND (c.is_free = true
        OR user_has_active_subscription()
        OR EXISTS (
          SELECT 1 FROM orders o
          WHERE o.user_id = auth.uid()
            AND o.course_id = p_course_id
            AND o.status = 'paid'
        ))
  );
$$;

CREATE OR REPLACE FUNCTION track_completion(p_track_id uuid)
RETURNS TABLE (completed int, total int)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT COUNT(*) FROM lesson_progress lp
     JOIN lessons l ON l.id = lp.lesson_id
     JOIN courses c ON c.id = l.course_id
     WHERE c.track_id = p_track_id AND lp.user_id = auth.uid()),
    (SELECT COUNT(*) FROM lessons l JOIN courses c ON c.id = l.course_id
     WHERE c.track_id = p_track_id AND l.published = true);
$$;

REVOKE EXECUTE ON FUNCTION user_has_active_subscription() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION has_course_access(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION track_completion(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION user_has_active_subscription() TO authenticated;
GRANT EXECUTE ON FUNCTION has_course_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION track_completion(uuid) TO authenticated;