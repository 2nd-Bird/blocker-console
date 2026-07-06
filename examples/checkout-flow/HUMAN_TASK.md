# HUMAN_TASK.md — Checkout Flow

> Agents append blockers here. Flip `[ ]` to `[x]` when done.
> Always note **why a human is needed** and **what it unblocks**.

## Payments

- [ ] Charge $47 to the shared Stripe test account
  - why: payment decision, no card on file for the agent
  - unblocks: end-to-end purchase test on staging
  - est: 5 min

- [ ] Approve the production price change in the Stripe dashboard
  - why: money-moving action, human sign-off required
  - unblocks: agent flips the pricing flag and ships
  - est: 10 min

## Compliance

- [x] Sign the updated terms-of-service PDF
  - unblocks: legal review closed 2026-07-01

## Store

- [ ] Enter the App Store Connect 2FA code when prompted
  - why: password / 2FA cannot be automated
  - unblocks: automated TestFlight upload resumes
  - est: 2 min
