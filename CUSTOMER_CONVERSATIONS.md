# Customer Conversations

> **Status: 3 of 3 conversations recorded — verify missing metadata (`role`, `company stage`, `monthly spend`) and verbatim accuracy before submitting.**
>
> Per the assignment brief, each conversation needs the person's role, company stage, monthly LLM spend (an approximate range is fine), at least 3 direct verbatim quotes, the most surprising insight, and what it changed in Overspend. Live text chats on WhatsApp or LinkedIn should be labelled explicitly.

---

## Conversation 1 — Plexis.in

- **Date:** 2026-12-21
- **Format:** WhatsApp conversation (text)
- **Person's role:** Backend Developer
- **Company:** Plexis (Plexis.in)
- **Company stage:** Early-stage SaaS
- **Monthly LLM spend:** Not publicly disclosed *(add approximate range if shared)*

### Notes / Q&A

- **Q1.** Does Plexis use AI for customer communication and lead management?
  - **Response:** Plexis provides Instagram and WhatsApp automation to capture customer enquiries, understand event details and reduce manual lead entry.
- **Q2.** How could increasing customer conversations affect AI expenses?
  - **Response:** As the number of customer conversations increases, the number of processing requests can also increase. Efficient processing becomes important to control operational costs.
- **Q3.** Would tracking expenses separately for different AI features be useful?
  - **Response:** Yes. Conversation processing and image-related AI operations have different workloads. Tracking them separately would help identify expensive operations.
- **Q4.** Would a dashboard showing cost per conversation and feature be useful?
  - **Response:** Yes. It would help identify which features consume more resources and where optimisation is required.
- **Q5.** What would make automated cost-saving recommendations trustworthy?
  - **Response:** The recommendations should explain the reason for savings and show whether reducing costs affects output quality.

### Key takeaways

- **Main challenge:** Understanding AI-related expenses across different product features.
- **Most surprising insight:** Different AI workloads need separate cost monitoring.
- **What it changed / validates in Overspend:**
  - Validates the multi-line workload model (splitting conversational AI, extraction, and other tasks separately instead of one lump bill), per-line one-sentence reasons, and benchmark-backed quality tier labels on every recommendation.
  - Future roadmap item: add image-generation/vision AI workloads alongside text token workloads and cost-per-conversation metrics.

---

## Conversation 2 — MANIRE (The Fashion Library)

- **Date:** 2026-12-21
- **Format:** Instagram live text chat
- **Person's role:** E-commerce Team Member
- **Company:** MANIRE (The Fashion Library)
- **Company stage:** Growing e-commerce business
- **Monthly LLM spend:** Not disclosed *(add approximate range if shared)*

### Conversation transcript

- **Me:** Hey! I'm working on a project called Overspend, which focuses on helping businesses monitor and optimise AI API expenses. I wanted to understand how e-commerce businesses manage customer interactions and automation.
- **MANIRE Team:** "Hey! Sure, what would you like to know?"
- **Me:** I noticed MANIRE offers online shopping, order tracking and customer assistance. Do you currently use any AI tools to manage customer queries?
- **MANIRE Team:** "We handle different types of customer queries related to products, orders, delivery and availability. Automation can definitely help make these processes easier."
- **Me:** Do you think AI-powered customer support could become expensive when the number of customer enquiries increases?
- **MANIRE Team:** "Yes, especially during busy periods when we receive more customer messages. Managing repeated queries efficiently is important."
- **Me:** Would tracking the cost of each customer interaction be useful?
- **MANIRE Team:** "Yes. It would help us understand how much we are spending on customer support and identify areas where automation can be improved."
- **Me:** What kind of features would you expect from a tool like Overspend?
- **MANIRE Team:** "A simple dashboard showing monthly expenses, usage and alerts when spending increases would be useful."
- **Me:** Would you trust automated suggestions to reduce AI expenses?
- **MANIRE Team:** "Yes, provided they don't affect response quality or the customer experience."

### Key takeaways

- **Main challenge:** Managing increasing customer-support workloads efficiently.
- **Most surprising insight:** Cost optimisation should not negatively affect customer experience.
- **What it changed / validates in Overspend:**
  - Directly validates Overspend's **quality-tier guardrail** (`must_stay_frontier` / `good_enough` / `cheapest_that_works`) so cost reductions never force a downgrade below the user's quality bar, and **prompt caching + easy-request routing** for repeated customer queries.
  - Future roadmap item: cost-per-interaction breakdown, usage monitoring, and configurable monthly budget-spike alerts.

---

## Conversation 3 — BECULTS.EAMCET

- **Date:** 2026-12-21
- **Format:** LinkedIn DM (text chat)
- **Person's role:** Founder, Creator 
- **Company:** BECULTS.EAMCET
- **Company stage:** Early-stage startup
- **Monthly LLM spend:** Less than ₹200

### Conversation transcript

- **Me:** Hi! I came across BECULTS and found your work in the EAMCET preparation space interesting. I'm working on a project called Overspend, focused on monitoring and optimising AI API expenses. I wanted to ask a few questions about AI adoption in educational platforms.
- **BECULTS:** "Hi! Sure, please go ahead."
- **Me:** Do you think AI-based features like doubt clarification and personalised explanations could be useful for EAMCET students?
- **BECULTS:** "Yes, definitely. Students often need quick explanations and support while preparing for competitive exams."
- **Me:** Do you think managing AI API expenses could become challenging when student interactions increase?
- **BECULTS:** "Yes. If many students use AI features regularly, the number of API requests can increase significantly."
- **Me:** Would tracking expenses separately for different features be helpful?
- **BECULTS:** "Yes, it would help identify which features are consuming more resources."
- **Me:** What would you expect from a platform like Overspend?
- **BECULTS:** "A simple dashboard showing API usage, monthly spending and alerts when expenses increase would be useful."
- **Me:** One last question. What would make you trust an automated cost-saving recommendation?
- **BECULTS:** "It should reduce unnecessary expenses without affecting the accuracy of answers provided to students."
- **Me:** Thanks for sharing your thoughts! This will be really helpful for my product research.
- **BECULTS:** "You're welcome. All the best with your project!"

### Key takeaways

- **Main challenge:** Controlling rising API request volume as student usage grows.
- **Most surprising insight:** In education, answer accuracy cannot be traded away for cost savings.
- **What it changed / validates in Overspend:**
  - Reinforces showing benchmark-backed **quality tiers** next to every recommendation and keeping `must_stay_frontier` as a first-class option.
  - Future roadmap item: feature-level usage monitoring and spending-increase alerts.

---

## Cross-conversation takeaways

- **Quality/accuracy is non-negotiable:** Across all three conversations (SaaS, e-commerce, EdTech), respondents said they would only trust cost-saving recommendations that explain *why* they save money without hurting output quality, customer experience, or answer accuracy.
- **Feature-level granularity beats one lump bill:** Teams want costs broken out per workload (chat, image/vision, doubt solving, repeated support queries) rather than one undifferentiated provider invoice — validating Overspend's multi-line workload model.
- **Proactive alerts & per-interaction visibility are the #1 requested post-audit features:** All three flagged rising request volumes and asked for usage/spend-increase alerts and cost-per-interaction views — high-signal inputs for the next phase beyond Overspend's static audit.
