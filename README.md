# CodeAlpha Event Registration

Task 2: Express and SQLite event registration system.

## Run
Requires Node.js 22.13+. Run `npm install`, `npm start`, open http://localhost:3000. Run `npm test` for API tests.

## API
- POST /api/signup and /api/login with email and password. Login returns bearer token.
- GET /api/events and /api/events/:id.
- POST /api/events/:id/register (authenticated).
- GET /api/registrations (authenticated).
- DELETE /api/registrations/:id (authenticated; id is event ID).

## Database
Users and events have a many-to-many relationship through registrations, with a composite primary key preventing duplicates. Two sample events are seeded. Passwords are salted and hashed with scrypt. Sessions expire after 24 hours and reset on restart. Capacity is checked before registration in the single-process demo. Organizer admin is optional and omitted. Production deployment would require HTTPS, persistent sessions and rate limiting.
