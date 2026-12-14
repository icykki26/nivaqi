# Deploying nivaqi for real

This is for an installation that holds a real pharmacy's stock, sales and books. The demo (`tODakku.ps1` with no switch) is not it:
the demo has public passwords, a trust-auth PostgreSQL port and placeholder tax and drug-schedule rows.

## What you need

- PostgreSQL 14 or newer, reachable only from the API host, with **scram-sha-256** authentication (never `trust`) and TLS if the database is on another machine.
- The eTamil 2.0.1 binary and the `nUlakam` libraries (`NIVAQI_LIBS`), Node 22 or newer for the web server, and a TLS reverse proxy with a certificate for your domain.
- A database role for the application that owns its own database and nothing else. Give it a long random password.

## Secrets: set them, never write them in a file in the repository

| Variable | What it is |
|---|---|
| `NIVAQI_DB` | the connection string: `host=… port=… dbname=… user=… password=…` |
| `ETAMIL_JWT_SECRET` | at least 32 random characters; signs the sign-in tokens. Changing it signs everybody out |
| `NIVAQI_COMPANY`, `NIVAQI_STATE_CODE` | the company name and its two-digit state code (first run only) |
| `NIVAQI_ADMIN_LOGIN`, `NIVAQI_ADMIN_NAME`, `NIVAQI_ADMIN_PASSWORD` | the first administrator (first run only; the password is at least 10 characters) |

`tODakku.ps1 -Production` refuses to start if `NIVAQI_DB` still holds `dev-only` or `CHANGE-ME`, or if the JWT secret is short or the demo one.

## First run

```powershell
powershell -File tODakku.ps1 -Production -Init
```

This applies the migrations and the base seed (roles, chart of accounts, settings, number series) and creates the first administrator. It refuses to run on a database that already has users. **It creates no products, no people, no tax rates and no drug schedules.**

Then sign in and, under **Settings**:

1. enter every **tax rate** (tax code, rate, date it applies from, and the notification it comes from);
2. enter the **drug schedules** your products use;
3. **verify** each row against its source. The dashboard warns until every row is verified. The program never supplies these: they are statutory, and the owner is responsible for them;
4. add the other users and give each a role. Roles: `nirvAki` (everything), `marunqALar` (pharmacist), `kaNakkALar` (accountant), `carakkALar` (storekeeper).

## Running it

```powershell
powershell -File tODakku.ps1 -Production      # API on 127.0.0.1:8100, web on 127.0.0.1:3000 (NIVAQI_WEB_PORT)
powershell -File tODakku.ps1 -Stop
```

Both listen on 127.0.0.1 only. Put a reverse proxy in front for HTTPS and set `NIVAQI_TRUST_PROXY=1` on the web server so the rate limit sees the real client address. An example for Caddy:

```
pharmacy.example.in {
    reverse_proxy 127.0.0.1:3000
}
```

The web server adds the security headers (CSP, frame, sniffing, referrer, permissions) and, when `NIVAQI_PRODUCTION=1` and the proxy says the request was HTTPS, HSTS. It limits sign-in and password calls to `NIVAQI_RATE_AUTH` per minute per address (10 by default) and everything else to `NIVAQI_RATE_API` (600), refuses bodies over 1 MB, and logs one line per request without the query string or the body.

## Backup and restore

```powershell
powershell -File tODakku.ps1 -Backup  D:\backups\nivaqi-2026-12-14.dump
powershell -File tODakku.ps1 -Restore D:\backups\nivaqi-2026-12-14.dump     # asks you to type the database name
```

Run the backup on a schedule and keep copies on another machine. A backup that has never been restored has not been tested: restore one into a spare database once a quarter.

## What is already protecting the data

- Passwords are bcrypt hashes; five wrong sign-ins lock the account for 15 minutes; an unknown login and a wrong password get the same answer.
- Every request re-reads the user and their roles from the database, so switching a user off or changing a role works at once, not when the token expires (8 hours).
- The last user who may do everything cannot be switched off or demoted; nobody can switch themselves off.
- Every row carries the tenant and company; money is whole paise; the journal cannot be edited, only reversed; the audit trail is append-only; document numbers have no gaps and a new fiscal year starts its own series by itself.

## What is NOT covered, and is yours to do before relying on it

- **Statutory data**: tax rates and drug schedules (above), and what your drug licence and state law require on invoices and registers (open questions Q2, Q3, Q6, Q7).
- **TLS and the host**: certificates, firewall, operating-system patches, disk encryption, who may log in to the server.
- **Load**: it has not been tested with many users at once. The eTamil server answers one request at a time per process; a database error inside a handler ends that request's work with an error, so keep an eye on `api.err` in the log folder.
- **An independent security review** and a browser and device test on the machines you actually use. The front end has been checked at a phone width and with an automated scan for labels, names and overflow, not with a screen reader.
- **Credit sales and customer credit limits**: v1 sells for cash, UPI or card only (decision 0019), so the credit limit on a customer is stored and not enforced.
- **GST returns**, e-invoicing and e-way bills: not part of v1.
