# Current System Audit

## Current Architecture
The current system is a Next.js (version 14) monolithic application using React for the frontend and Next.js API routes for the backend.
- **Frontend Architecture**: Next.js App Router (`src/app`), React components (`src/components`), styled with Tailwind CSS and Radix UI.
- **Backend Architecture**: Next.js API routes (`src/app/api`), handling file uploads (Excel), Google OAuth callbacks, and email sending logic.
- **Database Architecture**: SQLite via Prisma (`dev.db`).
- **Authentication Architecture**: NextAuth.js configured with a Google Provider. It uses the PrismaAdapter to store sessions and accounts in the database.
- **Gmail Architecture**: Uses `googleapis` to construct messages with the Gmail API, and `nodemailer` for generating the MIME raw format. Sent synchronously per request or per loop.
- **Excel Architecture**: Uses `exceljs` to parse `.xlsx` files and loads rows into the database as pending applications. It mutates the original `.xlsx` file to update status.
- **Resume/File Architecture**: Saves uploaded Excel files and potentially resumes into a local `uploads/` folder.
- **Scheduling Architecture**: Currently non-existent / reliant on the browser being open to hit the API route repeatedly or looping within an API route until daily limit is reached.
- **Logging Architecture**: A `Log` table in Prisma tracks email sending attempts (success and failure).

## Existing Application Workflow
1. User logs in via Google (NextAuth).
2. User imports an Excel file via `/api/import` which deletes previous pending applications, parses the new ones, and writes them to the DB.
3. User configures settings (subject, body, etc.).
4. The frontend likely pings `/api/send-next` repeatedly or in a loop to send emails one by one.
5. `/api/send-next` retrieves a pending application, builds a MIME message, sends via Gmail API, updates the Application and Log tables, and mutates the physical Excel file in the `uploads/` directory.

## Existing API Endpoints
- `/api/auth/[...nextauth]`
- `/api/import`: POST to import Excel.
- `/api/send-next`: POST to send the next email in the queue.
- `/api/quick-send`
- `/api/settings`
- `/api/upload`

## Existing Prisma Models
- `User`, `Account`, `Session`, `VerificationToken` (standard NextAuth)
- `Settings`
- `Application`
- `Log`

## What can be reused
- The **Next.js Backend/API layer** can be retained as the secure backend API. We can convert existing routes to support the new multi-tenant architecture and add new routes for Flutter.
- **Prisma**: The ORM layer is excellent and can be kept.
- **Gmail sending logic** (Nodemailer + Gmail API) is solid, but needs to be moved to a background worker.
- **NextAuth** can be kept for Google authentication, but we may need to expose custom token/session endpoints or use JWT for the Flutter Web frontend to authenticate.
- **Excel parsing logic** with `exceljs` is reusable but should not mutate the original file locally.

## What needs modification
- **Database**: Needs to be migrated from SQLite to PostgreSQL (e.g., Supabase) to support concurrency, background workers, and production deployment.
- **Tenant Isolation**: Needs strict verification in every endpoint. The current endpoints do use `session.user.id`, which is good, but the data models need expansion (Campaigns, Contacts, Resumes, etc.).
- **Excel storage**: Should move from local `uploads/` to Object Storage (like Supabase Storage).
- **Authentication**: Needs adaptation so Flutter Web can log in and communicate securely with the Next.js API.

## What needs replacement
- **Frontend**: The entire React/Next.js frontend will be replaced by Flutter Web.
- **Scheduling**: The current approach of hitting `/api/send-next` must be replaced by a true background job queue (e.g., Google Cloud Tasks, or a DB-based worker system) that runs independently of the browser.
- **Original Excel Mutation**: Mutating the Excel file on disk for every sent email must be replaced with robust Database state management + Dashboard views.

## Migration Risks
- **Authentication Bridge**: Securing the connection between a separately hosted Flutter Web app and the Next.js backend, especially with NextAuth, which is heavily cookie/browser-optimized.
- **Background Workers**: Ensuring Cloud Tasks/background workers can securely invoke the backend to process emails without being exposed to public abuse.

## Recommended Final Architecture
- **Frontend**: Flutter Web hosted on Vercel, Firebase Hosting, or Cloud Run.
- **Backend**: Next.js API deployed on Vercel or Cloud Run.
- **Database**: PostgreSQL (Supabase Free Tier) using Prisma.
- **Storage**: Supabase Storage (Free Tier) for Resumes and original Excel files.
- **Job Queue / Scheduling**: A lightweight DB-based queue (using a `ScheduledJob` table and a cron worker endpoint) OR Google Cloud Tasks for robust retry and scheduling mechanisms. Given the free-first requirement, a Cloud Scheduler triggering a Next.js API route that processes DB jobs might be the most cost-effective starting point before moving to Cloud Tasks.
- **Gmail / Calendar APIs**: Kept server-side, driven by the background worker.
