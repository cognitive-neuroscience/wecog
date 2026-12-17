---
status: accepted
---

# Plain SQL on PostgreSQL behind a data layer

The database is PostgreSQL, accessed with plain SQL through the `pg` driver. There is no ORM, because ORMs were a pain in the lab's past projects and our safety rules live in the database itself. All SQL sits in each domain's data layer. Routes and rules call data-layer functions and never see SQL, so the database tool can be swapped later without touching the rest. Migrations are numbered plain `.sql` files. Three database roles enforce the data rules: app (insert-only on Trials, StepRun Events, the raw archive and the Audit Log), deleter (ethics deletions) and migrator (schema changes and the legacy Stroop migration). Row shapes are Zod schemas in `shared`, and integration tests run every query against a real PostgreSQL.

## Considered Options

- **Drizzle**: typed and close to SQL, but still an ORM layer and generated migrations need careful review.
- **Prisma**: popular, but the schema is not TypeScript, it hides the SQL, and permission rules are hand-written SQL anyway.
- **Kysely**: a typed query builder, the closest alternative. Rejected to keep one way of writing queries.
- **MySQL, as in legacy**: rejected in favour of PostgreSQL's JSON columns and fine-grained permissions.

## Consequences

- Query results are not type-checked against the database at compile time. Integration tests against a real database cover this.
- More hand-written code than an ORM, kept in one place per domain.
- Better Auth uses its own query code for its own tables. That stays inside the login library.
