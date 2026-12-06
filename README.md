# Deltek Timekeeping

Deltek Time & Expense front end for a Deltek-to-ADP time-to-payroll REST API integration. Employees enter weekly timesheets with start and end times, managers approve them, and approved time entries are exposed over a REST API so the integration middleware can pull them into ADP payroll.

This app is the Deltek side only. It works with two companion apps: ADP Payroll and the Integration Middleware.

## What it does

- Weekly timesheets: one row per line (project, task, pay type), one column per day (Mon-Sun). Every day cell has a start time and an end time; hours are worked out from them (hours = end - start - meal, meal 0.5h by default, rounded to the nearest 0.25). Hours are read-only and computed.
- Status flow: Draft -> Submitted -> Approved -> Sent to ADP. An approved week can be reopened to Draft for corrections; a sent week is locked.
- Acting-as switcher: enter hours as any employee.
- Approvals: the team manager (Sarah Chen) reviews submitted weeks and approves them or returns them with a note.
- Clock In/Out: clock-in sets today's start time and clock-out sets today's end time on the current week's timesheet.
- Directory: employees with Deltek ID and ADP associate ID side by side (associate ID editable inline), plus projects, tasks, and pay types.

## How to run it

Requires Node 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with username `integration` and password `deltek123`. The sign-in returns a bearer token that lasts 1 hour.

```bash
npm run build
npm start
```

## API

All routes except sign-in need `Authorization: Bearer <token>`. Without a token they answer 401.

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/auth/token` (also `/api/auth/token`) | Sign in `{username, password}` -> `{token, expiresIn}` |
| GET | `/api/employees` | List employees |
| PUT | `/api/employees/:id` | Update an employee (e.g. ADP associate ID) |
| GET | `/api/projects` | List projects and tasks |
| POST | `/api/projects` | Add a project |
| GET | `/api/pay-types` | List pay types |
| POST | `/api/pay-types` | Add a pay type |
| GET | `/api/timesheets?week=2026-11-30&employeeId=E-1001&status=submitted` | List timesheets, filtered |
| GET | `/api/timesheets/:id` | One timesheet |
| POST | `/api/timesheets` | Create a draft timesheet |
| PUT | `/api/timesheets/:id` | Update a draft timesheet |
| POST | `/api/timesheets/:id/submit` | Draft -> Submitted |
| POST | `/api/timesheets/:id/approve` | Submitted -> Approved |
| POST | `/api/timesheets/:id/return` | Submitted -> Draft, with a note |
| POST | `/api/timesheets/:id/reopen` | Approved -> Draft |
| POST | `/api/timesheets/:id/mark-sent` | Approved -> Sent, and records a sync run |
| GET | `/api/time-entries?status=approved&period=2026-11-30..2026-12-13` | Daily entries from approved timesheets only, each with `date`, `start_time`, `end_time`, `meal_hours`, `paycode`, `hours`, `employee`, and `sourceRef` (`DEL-YYYYWww-L##`, unique per line-day) |
| GET | `/api/sync-runs` | Record of mark-sent events |
| GET/POST | `/api/clock` | Today's punches; clock in/out |
| POST | `/api/seed` | Reset all tables to the sample data (no auth) |

Validation answers 400 when end is not after start, or hours are not above 0 and at most 24. A sent timesheet is locked and answers 409 on update. A status move that does not fit the flow (for example approving a draft) answers 409.

## Sample data and reset

POST `/api/seed` restores the sample data, and the "Reset to sample data" button in the header does the same. Seeding is idempotent: running it twice gives the same data.

Sample data: 5 employees (Sarah Chen, Marcus Webb, Priya Nair, Tom Alvarez, Lena Fischer), projects 1001 Website Build and 2005 Support, pay types REG, OT, VAC, SICK, HOL, TRV, and timesheets for the week of Nov 30-Dec 4, 2026: Sarah Chen approved (40h), Lena Fischer approved (32h), Tom Alvarez approved with TRV lines (22.5h) and no ADP associate ID yet, Marcus Webb submitted (40h), Priya Nair draft (37.5h). That shape gives the middleware 9 approved lines from Sarah and Lena (5 + 4) and 3 approved TRV lines from Tom.

## Data storage

`lib/db.ts` is the only data layer: `readTable(name)` / `writeTable(name, rows)`. Two backends sit behind it:

- Local JSON files under `data/tables/` when `BLOB_READ_WRITE_TOKEN` is not set (local development).
- Vercel Blob (one JSON file per table, key `deltek-timekeeping/tables/<name>.json`) when the token is set.

On Vercel (`VERCEL=1`) the Blob token is required and the app fails loudly at startup if it is missing. A Postgres backend can be added later behind the same `readTable`/`writeTable` interface.

## What this proves

API integration skills: designing the integration (timesheet -> approved time entries -> payroll), bearer token auth, paycode mapping (Deltek TRV to ADP TRVL), error handling with 400/500 responses, and testing with Postman.

## Deploy

Deployment is done with `deploy.sh` once the Vercel project exists:

```bash
./deploy.sh deltek-timekeeping
```

The script uploads the source files (excluding `node_modules`, `.next`, `.git`, and `data/`), collects each file's SHA1 and size, then creates a production deployment for the project under the Hass Team. The project must already exist in the Vercel dashboard, and the Blob store must be connected so `BLOB_READ_WRITE_TOKEN` is set.

## Production storage configuration

This project uses its own private Vercel Blob store: **deltek-data**. Do not connect
other application projects to this store. Each app also prefixes its table
paths with `deltek-timekeeping/tables/` as a second isolation boundary.

Vercel deployments always use persistent storage with the connected store's
`BLOB_deltek-data_ID` and OIDC identity (or an explicit `BLOB_READ_WRITE_TOKEN`).
Storage failures are reported instead of falling back to an empty memory store.
Private SDK reads bypass the cache; saves explicitly overwrite the table file.
Defaults are returned only for missing tables and never written during reads,
so a new server instance cannot overwrite a concurrent save. Local development
uses memory unless an explicit Blob read/write token is provided.

Table files use whole-table replacement. This practice project expects one
sync run at a time; concurrent writers need database transactions or ETag
conflict handling before this is used for production payroll.
