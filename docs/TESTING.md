# Testing Guide

This document explains the test strategy, how to run tests, and what to look for in results for the Fitsera project.

## Strategy

- Scope
  - Backend: bookings lifecycle (create on checkout, delete), listing availability filtering, order item enrichment, auth, and DB pool config.
  - Frontend: profile booking modal + delete, checkout saved-address selection, product image gallery, hero click-through, size labels in listings.

- Types
  - Unit: focused methods, DTO mappers, repository query behavior (via JPA test slices where suitable).
  - Integration: controller + repo + DB with Spring context (H2 in-memory under `test` profile).
  - System: manual/E2E checks for critical user flows (documented as test cases).

- Data
  - Tests create their own users, products, listings, bookings, and orders; no external DB required.

## How To Run

- Windows (PowerShell)
  - `cd fitsera-backend`
  - PowerShell can swallow `-D` args if placed first. Use any of:
    - `./mvnw.cmd -q test -Dspring.profiles.active=test`
    - `./mvnw.cmd -q --% -Dspring.profiles.active=test test`
    - or set env: `$env:SPRING_PROFILES_ACTIVE='test'; ./mvnw.cmd -q test`

- macOS/Linux
  - `cd fitsera-backend`
  - `./mvnw -q test -Dspring.profiles.active=test`

Reports are written to `fitsera-backend/target/surefire-reports`.

### Run a single test/class

- One class: `./mvnw -q -Dtest=BookingControllerTest test`
- One method: `./mvnw -q -Dtest=BookingControllerTest#cancelBooking_removesBooking_andOrderItem test`

## Current Automated Tests

- BookingControllerTest
  - Verifies DELETE `/api/v1/bookings` removes the booking rows and the matching order item; deletes the order if empty.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/BookingControllerTest.java`

- ListingAvailabilityTest
  - Verifies `ListingRepository.findAvailableListings(from,to)` excludes listings overlapping any booking in the range.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/ListingAvailabilityTest.java`

- BookingControllerMultiItemTest
  - Order has two items for different listings/dates; cancel removes only the matching booking and order item; order remains with the other item.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/BookingControllerMultiItemTest.java`

- CartServiceCheckoutTest
  - `CartService.checkout(user)` creates the order, writes a `ListingBooking` row, and clears the cart.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/CartServiceCheckoutTest.java`

- CartSecurityTest
  - Ensures `/api/v1/cart` requires authentication (expects a 4xx status for unauthenticated calls).
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/CartSecurityTest.java`

- BookingOverlapQueryTest
  - Validates overlap detection: inclusive boundaries count as overlapping; non-overlapping windows return false.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/BookingOverlapQueryTest.java`

- BookingControllerUnauthorizedTest
  - Attempts to cancel a booking as a different user and expects an authorization error.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/BookingControllerUnauthorizedTest.java`

- BookingControllerSingleDayTest
  - Covers single-day bookings (start == end) for both creation (via setup) and deletion via cancel endpoint.
  - Class: `fitsera-backend/src/test/java/com/fitsera/fitsera_backend/BookingControllerSingleDayTest.java`

## Test Profile Configuration

The `test` Spring profile uses an in‑memory H2 database; no external services are needed.

- `fitsera-backend/src/test/resources/application-test.properties`
  - H2 JDBC URL, `hibernate.hbm2ddl.auto=create-drop`, JPA/Hibernate defaults.

## Interpreting Results

- Surefire XML files (`TEST-*.xml`) show totals for tests, failures, errors.
- Plain text `.txt` files contain per-test stdout/stderr.
- Common warnings (safe to ignore for tests):
  - Spring Security generated password banner
  - Hibernate H2 dialect note
  - Mockito byte-buddy agent banner

HTTP status note
- Depending on Spring Security’s entry point, unauthenticated requests to protected endpoints may return 401 (Unauthorized) or 403 (Access Denied). The security test accepts any 4xx to avoid coupling to a specific entry point.

## Manual Test Cases (UAT)

Use these as acceptance checks after backend changes.

1) Profile Rentals Modal + Delete
   - Pre: checkout an item with dates.
   - Steps: Profile → click rental card → modal shows start/end/days/price → click Remove Booking.
   - Expected: 204 response; item removed from list; listing becomes visible on rentals again (if status is AVAILABLE).

2) Checkout Saved Address
   - Pre: user has at least one saved address.
   - Steps: open Checkout → select saved address.
   - Expected: shipping form auto-fills (editable), order summary totals unaffected.

3) Product Page Thumbnails
   - Steps: click thumbnails.
   - Expected: main image updates; active thumb highlighted.

4) Homepage Hero Click-through
   - Steps: click a hero listing card.
   - Expected: navigates to the product page for that listing.

## CI Suggestions

- Add a GitHub Actions workflow to run `mvn -q test -Dspring.profiles.active=test` on pull requests.
- Cache Maven dependencies; publish surefire reports as artifacts for quick inspection.

### Optional: Coverage
- Add JaCoCo for coverage reporting and a threshold (e.g., 75%).
- Sample plugin (pom.xml):
  - `org.jacoco:jacoco-maven-plugin` with goals `prepare-agent` (test) and `report` (verify).

### Optional: Toolchains (pin JDK 17)
- If building with very new JDKs causes javac/processor issues, configure a Maven toolchain for JDK 17 and/or ensure Lombok is up to date.
