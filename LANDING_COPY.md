# Landing copy

The copy on the live landing page (`src/app/page.tsx`), plus the social proof block, which is kept here rather than on the page (see the note below).

## Hero headline (9 words)

> Find out what your LLM API bill should cost.

Why: it's the question the target user is already asking when their bill jumps. It promises an answer, not a dashboard.

## Subheadline (23 words)

> Describe your workload in plain English. Overspend checks cheaper models, prompt caching, batch pricing and routing, and shows every saving line by line.

Why: it says what you put in (plain English, no token maths), what the tool checks (the four levers an engineer would recognise), and what you get back (line by line, so it can be checked).

## Primary CTA

> **Audit my LLM bill**
>
> Free, no sign-up, about two minutes.

Why "audit": the page's visual is an audited bill, and "audit" sets the expectation that the output can be checked, not just trusted. The line under the button answers the three reasons people don't click: cost, sign-up, time.

## Social proof (mocked)

**These quotes are mocked.** They are placeholders written for this assignment, not said by real people, and they are deliberately **not shown on the live page**: placeholder testimonials on a public page read as fake ones, however they're labelled. They will be replaced with real quotes from the customer conversations (with permission) before they appear anywhere.

> "We'd been sending ticket tagging to our biggest model for a year. Nobody had looked."
> — Engineering lead, Series A SaaS *(mocked)*

> "The useful part was seeing which saving needed which code change."
> — Founder, seed-stage AI startup *(mocked)*

> "I sent the report link to our CFO before I'd changed a line of code."
> — Staff engineer, growth-stage fintech *(mocked)*

What the page shows instead: an example bill calculated live by the real engine from today's prices, which is proof that can be checked.

## FAQ

**Is my data stored?**
Not unless you save your report. You can run the audit without an account or an email. If you describe your workload in plain English, that text is sent to an AI model only to fill in the form, and isn't kept. If you save the report, we store your workload numbers and email; the shareable link shows models, volumes and savings, never your email or company name.

**How accurate is this?**
The prices are exact: each one is copied from the provider's official pricing page, with the date it was checked. The savings are estimates, because they depend on your real token counts, how often your cache is hit (we assume 90%) and how much traffic can be routed to a smaller model. Every assumption is shown next to the number it affects.

**How do you decide a cheaper model is good enough?**
Models are grouped into quality tiers for each kind of task, based on public benchmarks and leaderboards. You choose the quality you need, and we only suggest models in a tier that meets it. The tiers and their sources are public.

**Is any of this calculated by AI?**
No. AI is used in one place only: turning a plain-English description into form fields, which you review before anything is calculated. Every cost and saving comes from ordinary, tested code.

**Will I need to change my code?**
Usually a little. Switching model is often a one-line change, caching may need your prompt reordered so the fixed part comes first, and batch jobs use a different API endpoint. The report says which change each saving needs.

> Build note: the "Is my data stored?" answer is a promise the build has to keep. The intake endpoint must not log the user's text, and the public report must strip email and company name (MVP feature 6).
