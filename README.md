# Sweety — Blood glucose tracker

Sweety is a personal glucose logbook built with React, Express and PostgreSQL. A patient signs in, selects a date and records up to four readings in mg/dl. Reports use the same readings as the logbook and update after each change.

![Daily logbook with three sample readings](docs/logbook.png)

## Run locally

Install Node.js 22.12 or later, npm, and PostgreSQL with its command-line tools. Start PostgreSQL. From the project folder:

```sh
npm ci
cp .env.example .env
createdb sweety
```

The database command assumes your current PostgreSQL role can create databases. If a database administrator creates it for you, use that database and a role with permission to create tables. Edit the local `.env` before continuing.

| Variable | Local setup |
| --- | --- |
| DATABASE_URL | Connection URL for the database you created, e.g. `postgresql://your_role:your_password@localhost:5432/sweety`. URL-encode special characters in credentials. |
| PORT | Express port, default 3001. The Vite development proxy reads the same setting. |
| APP_TIME_ZONE | Calendar used for today, default Asia/Kolkata. |
| COOKIE_SECURE | Use false for local HTTP. Set true when serving over HTTPS. |
| DEMO_PASSWORD | Choose an 8-character or longer password for the optional seed, up to 72 UTF-8 bytes. |

Create the tables, optionally load sample data, and start the API:

```sh
npm run db:setup
npm run seed
npm run server
```

In a second terminal in the same folder:

```sh
npm run client
```

Open the local URL printed by Vite (normally http://localhost:5173). Create an account, or sign in as **demo@sweety.example** using your DEMO_PASSWORD. The seed includes synthetic readings for today and for the current and previous calendar months. Running it again preserves existing readings.

For a single-server build, stop the development API and run:

```sh
npm run build
npm start
```

Visit http://localhost:3001 or the configured port.

## Try the workflow

1. Open **Logbook** and select a date. Select **Add reading**, pick a slot, and enter a whole number from 40 to 600.
2. Use the pencil on a recorded slot to change its date, slot or value. Use the bin and confirm to delete it.
3. Open **Reports**. Choose **Daily**, **Month to date** or **Previous month**. The selected date controls all three reports.
4. Sign out and create a second account to see a separate, empty logbook.

![Editing a sample reading](docs/reading-form.png)

![Month-to-date report](docs/reports.png)

## Tests

```sh
npm test
```

The Node test runner starts the actual Express app on an ephemeral port and applies the schema to a fresh in-memory PGlite database. Tests run without a local database or credentials. They cover login/logout, bcrypt storage, ownership checks, concurrent duplicate requests, the four-slot limit, invalid dates and values, editing and deleting, report arithmetic, leap years, year rollover and empty reports. The browser screenshots were captured separately with the production build connected to PostgreSQL.

## API

All routes start with `/api`. Registration and login set an HttpOnly session cookie. Other routes require it. Errors return a JSON object with an `error` message.

| Method | Route | Input or result |
| --- | --- | --- |
| POST | /auth/register | name, email, password |
| POST | /auth/login | email, password |
| GET | /me | Current patient's ID, name, calendar date and ordered slot names |
| POST | /auth/logout | Revoke session |
| GET | /readings | Current patient's readings, newest day first |
| POST | /readings | Create with date, slot and value |
| PUT | /readings/:id | Replace date, slot and value |
| DELETE | /readings/:id | Delete owned reading |
| GET | /reports/:type?date=YYYY-MM-DD | daily, mtd or monthly |

For example, a reading body is `{"date":"2026-10-15","slot":2,"value":128}`. Slots 0 through 3 correspond to morning (fasting), after breakfast, after lunch and after dinner.

## Notes

- Dates are calendar dates in one configured time zone. All ranges include both endpoints. For 15 October, the daily report covers the 15th, month-to-date covers 1–15 October, and monthly covers 1–30 September.
- Average means the arithmetic mean of individual readings. The UI displays one decimal place. Empty reports show a count of zero and dashes for unavailable statistics.
- The four allowed slot IDs and a unique constraint on patient, date and slot enforce the daily cap even for simultaneous requests. A fifth entry gets a daily-limit message. An earlier duplicate gets a slot-specific message.
- Emails are trimmed and lowercased. Passwords are bcrypt-hashed. Random session tokens expire after seven days, and only token digests are stored in PostgreSQL. Seed only a development database.
- With more time I would add per-patient time zones, password recovery, login rate limiting, automatic expired-session cleanup and automated browser checks in CI.

## Publish the submission

The supplied project archive includes the Git history on the main branch. Extract it, open a terminal in the sweety directory, and check `git log --oneline`. With the GitHub CLI installed, publish it from a signed-in account:

```sh
gh auth login
gh repo create sweety-glucose-tracker --public --source=. --remote=origin --push
```

Use the repository URL printed by GitHub for submission.
