# TRON Energy API

A small Node.js API that quotes and delegates TRON Energy/Bandwidth: given a target address and amount, it prices the delegation against the live resource market, checks the delegator's available stake, and returns a ready-to-sign delegation plan.

> Sample service written for demonstration. Keys are read from environment variables; none are included.

## Endpoints
- `GET /quote?address=T...&energy=65000&hours=24` — price quote with expiry.
- `POST /delegate` — creates a delegation order (address, energy, duration) and returns order status.
- `GET /orders/:id` — order status: pending / delegated / reclaimed.

## Design notes
- **Quotes expire.** Energy prices move; every quote carries a TTL and the delegate endpoint re-validates price before executing.
- **Reclaim scheduling.** Delegations are time-boxed; a worker reclaims stake at expiry so capital isn't stranded.
- **Idempotent orders.** Client-supplied idempotency keys prevent double-delegation on retries.

## Author
Jitendra Maheshwari — IAM Solution Architect building blockchain tooling (Solidity, TRON, BSC). [LinkedIn](https://www.linkedin.com/in/jitendra7th/)
