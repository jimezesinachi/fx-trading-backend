# FX Trading App – Test Checklist & Spec

This document is the execution checklist for tests. It reflects the current implementation (idempotency, error catalog, single‑object service params, JSON‑string idempotency storage).

## 1) Test Setup

- [ ] Use a dedicated test DB (`DATABASE_URL_TEST` or separate schema).
- [ ] Ensure `NODE_ENV=test`.
- [ ] Mock `MailerService` to avoid real SMTP calls.
- [ ] Mock `fetch` for FX API.
- [ ] Helpers:
  - [ ] `createUser({ email, password, verified })`
  - [ ] `issueJwt({ userId, email })`
  - [ ] `seedWallet({ userId, currency, amountMinor })`
  - [ ] `idempotencyKey()`

## 2) Auth & OTP

### Unit

- [ ] `AuthService.register({ email, password })`
  - [ ] creates user
  - [ ] sends OTP
  - [ ] resends OTP for unverified existing user
  - [ ] rejects verified existing user
- [ ] `AuthService.verifyOtp({ email, otp })`
  - [ ] success returns JWT
  - [ ] invalid OTP → 401
  - [ ] expired OTP → 401
  - [ ] invalid email → 401
- [ ] `AuthService.login({ email, password })`
  - [ ] verified → JWT
  - [ ] invalid credentials → 401
  - [ ] unverified → 403 + OTP resent
- [ ] `AuthService.resendOtp({ email })`
  - [ ] unverified → OTP sent
  - [ ] verified → 400
  - [ ] non‑existent → 400

### Integration

- [ ] `POST /auth/register`
- [ ] `POST /auth/verify`
- [ ] `POST /auth/login`
- [ ] `POST /auth/resend-otp`

## 3) Users

### Integration

- [ ] `GET /users/me`
  - [ ] valid token → returns id/email/isVerified
  - [ ] invalid or missing token → 401
  - [ ] unknown user → 404

## 4) Wallet

### Unit

- [ ] `WalletService.fund({ userId, currency, amountMinor })`
  - [ ] increases balance
  - [ ] transaction created
  - [ ] invalid amount → 400
- [ ] `WalletService.convert({ userId, fromCurrency, toCurrency, amountMinor })`
  - [ ] debits fromCurrency
  - [ ] credits toCurrency
  - [ ] insufficient → 400
  - [ ] same currency → 400
  - [ ] too small → 400
  - [ ] FX rate applied correctly

### Integration

- [ ] `GET /wallet`
- [ ] `POST /wallet/fund`
- [ ] `POST /wallet/convert`

## 5) Trades

### Unit

- [ ] `TradesService.trade({ userId, counterpartyUserId, fromCurrency, toCurrency, amountMinor })`
  - [ ] debits/credits correctly
  - [ ] self‑trade → 400
  - [ ] insufficient user → 400
  - [ ] insufficient counterparty → 400
  - [ ] too small → 400
  - [ ] unverified user → 403
  - [ ] trade + 4 tx records created

### Integration

- [ ] `POST /wallet/trade`

## 6) FX Rates

### Unit

- [ ] `FxService.getRate({ base, quote })`
  - [ ] returns cached rate
  - [ ] fetches rate when cache expired
  - [ ] uses grace window when API fails
  - [ ] throws 503 when no cached rate and API fails

### Integration

- [ ] `GET /fx/rates`

## 7) Transactions

### Integration

- [ ] `GET /transactions`
  - [ ] pagination
  - [ ] filter by type
  - [ ] filter by status

## 8) Idempotency

**Applies to** `POST /wallet/fund`, `POST /wallet/convert`, `POST /wallet/trade`.

- [ ] missing `Idempotency-Key` → 400
- [ ] first request succeeds
- [ ] retry with same key returns stored response
- [ ] same key + different payload → 400
- [ ] concurrent request → 409 (or stored response if already completed)
- [ ] verify `responseBody` stored as JSON string
- [ ] verify returned response is parsed object

## 9) Error Response Consistency

- [ ] All errors match `{ message, error, statusCode }` shape.
- [ ] Verify across auth, wallet, trade, fx, users.

## 10) Meta Checks

- [ ] `npm run format` runs cleanly.
