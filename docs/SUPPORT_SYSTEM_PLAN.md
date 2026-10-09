# KitchenJobs Support System

KitchenJobs support is one continuous journey with three connected areas:

- A public, searchable help centre for candidates and recruiters.
- A private ticket portal for signed-in candidates and recruiters.
- An RBAC-protected workspace for the KitchenJobs support team.

## Delivery phases

1. Foundation: help articles, authenticated tickets, replies, ownership checks, and support-team RBAC.
2. Self service: audience-aware search, article detail pages, related articles, and ticket deflection.
3. Operations: assignment, priorities, internal notes, saved replies, SLA indicators, and reporting.
4. Automation: contextual suggestions and a conversation assistant grounded only in published help content.

## Public routes

- `/help-center` — search and browse published articles.
- `/help-center/[slug]` — read one published article.

## Signed-in routes

- `/support` — role-aware support home.
- `/support/new` — guided request form.
- `/support/requests` — the current user''s requests.
- `/support/requests/[ticketId]` — request conversation and status.

## Admin areas

- Ticket inbox
- Guest enquiries
- Complaints
- Help articles
- Saved replies (planned)
- Support reports and SLA tracking (planned)

Public articles remain separate from editorial blog posts. Ticket ownership and account type are always derived on the server. Internal notes are never returned by customer-facing endpoints. View-only support admins can read records, while editors and the Supreme Admin can change them.
