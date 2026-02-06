# FX Trading App Backend

NestJS + TypeORM + PostgreSQL backend for an FX Trading App with OTP verification,
multi‑currency wallets, FX conversions/trades, and transaction history.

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
DATABASE_URL_TEST=postgres://user:pass@localhost:5432/fx_app_test
```

FX rates are fetched from ExchangeRate-API using `FX_API_KEY`.

## Key Assumptions

- All monetary amounts are **minor units only** and represented as **string** in API and DB.
- Currency conversion uses **round down** (floor) when converting.
- Users must be verified before wallet actions.
- FX rates are cached in memory for 60s with a 10‑minute grace window.
- `amountMinor` must be a positive integer string and <= PostgreSQL `BIGINT`.
- `Idempotency-Key` is required and must be a UUID v4.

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
- **Idempotency** for fund/convert/trade requests to safely retry without double spending.

## Notes

- TypeORM `synchronize: true` is enabled for local development.
- For production, replace with migrations.

## Idempotency

`POST /wallet/fund`, `POST /wallet/convert`, and `POST /wallet/trade` require an `Idempotency-Key` header.
Use a new unique key (UUID v4) for each intended operation. Reusing a key safely returns the original
response or retries the original request if it previously failed.

## Error Shape

All errors return the same shape:

```json
{
  "message": "Readable error message",
  "error": "Bad Request",
  "statusCode": 400
}
```

## Tests

Run the test suite:

```bash
npm test
```

### Test Database

Tests use `DATABASE_URL_TEST` when provided, otherwise they default to `postgres://postgres:postgres@localhost:5432/fx-trading-api-test`.
