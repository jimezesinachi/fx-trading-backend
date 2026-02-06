# FX Trading App Backend

NestJS + TypeORM + PostgreSQL backend for FX Trading App.

## Setup

1. Create a PostgreSQL database.
2. Copy `.env.example` to `.env` and fill values.
3. Install dependencies and run:

```bash
npm install
npm run start:dev
```

API docs are available at `http://localhost:3000/docs`.

## Environment Variables

```sh
DATABASE_URL=postgres://user:pass@localhost:5432/fx_app
JWT_SECRET=your-secret
OTP_TTL_MINUTES=10
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-user
SMTP_PASS=your-pass
FX_API_KEY=your-api-key
FX_CACHE_TTL_SECONDS=60
```

FX rates are fetched from ExchangeRate-API using `FX_API_KEY`.

## Key Assumptions

- All monetary amounts are **minor units only** and represented as **string** in API and DB.
- Currency conversion uses **round down** (floor) when converting.
- Users must be verified before wallet actions.
- FX rates are cached in memory for 60s with a 10‑minute grace window.

## API Summary

- `POST /auth/register` → send OTP
- `POST /auth/verify` → verify OTP, returns JWT
- `POST /auth/login` → login with email/password, returns JWT
- `POST /auth/resend-otp` → resend OTP for unverified user
- `GET /users/me` → get current user profile
- `GET /wallet` → wallet balances
- `POST /wallet/fund` → fund wallet
- `POST /wallet/convert` → currency conversion
- `POST /wallet/trade` → trade with another user
- `GET /fx/rates` → current rate
- `GET /transactions` → transaction history

## Architectural Decisions

- **PostgreSQL BIGINT** for money storage; entities use `string` to avoid precision loss.
- **TypeORM transactions + row locks** to prevent double‑spend.
- **FX in‑memory cache** to reduce provider calls and latency.

## Notes

- TypeORM `synchronize: true` is enabled for local development.
- For production, replace with migrations.

## Idempotency

`POST /wallet/fund`, `POST /wallet/convert`, and `POST /wallet/trade` require an `Idempotency-Key` header.
Use a new unique key for each intended operation; reusing a key safely retries the original request.
