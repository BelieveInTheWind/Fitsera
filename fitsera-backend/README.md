# Fitsera Backend

Spring Boot backend for Fitsera clothing rental.

## Quick Start

- Java: 17+
- Build: Maven Wrapper included

Run server
- `./mvnw spring-boot:run`
- Default port: `8080`

DB
- Default `application.properties` targets a Supabase Postgres pooler.
- For local dev without Supabase, set your own PostgreSQL URL or run under the `test` profile.

## Testing

Profile: `test` (H2 in‑memory)
- Windows: `./mvnw.cmd -q test -Dspring.profiles.active=test`
- macOS/Linux: `./mvnw -q test -Dspring.profiles.active=test`

See `../docs/TESTING.md` for full details.

## Key Endpoints

- Bookings
  - DELETE `/api/v1/bookings?listingId={id}&start=YYYY-MM-DD&end=YYYY-MM-DD`
    - Auth required (Bearer token)
    - Deletes matching booking rows and removes the corresponding order item; deletes the order if empty

- Listings
  - GET `/api/v1/listings`
    - Defaults to show only AVAILABLE listings without bookings between today..+1 year
  - GET `/api/v1/listings/filter?from=YYYY-MM-DD&to=YYYY-MM-DD&...`
    - Excludes listings overlapping the provided range

## Notes

- Connection pool size is set low in `application.properties` due to Supabase session pool limits.
- JWT signing secret configured via `app.jwt.secret`.

