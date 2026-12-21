// TRON Energy delegation API — sample service.
// Keys come from the environment; none are included in this repo.
import express from "express";
import crypto from "node:crypto";

const app = express();
app.use(express.json());

const QUOTE_TTL_MS = 60_000;
const orders = new Map();       // orderId -> order
const idempotency = new Map();  // idempotencyKey -> orderId

// In production this reads the live energy market + delegator stake
// via TronGrid / a full node. Stubbed here for the sample.
async function marketPricePerEnergySun() {
  return 65; // sun per energy unit per day (illustrative)
}

async function availableEnergy() {
  return Number(process.env.DELEGATOR_AVAILABLE_ENERGY ?? 10_000_000);
}

function isTronAddress(a) {
  return typeof a === "string" && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a);
}

app.get("/quote", async (req, res) => {
  const { address, energy, hours } = req.query;
  const energyNum = Number(energy);
  const hoursNum = Number(hours ?? 24);
  if (!isTronAddress(address) || !(energyNum > 0) || !(hoursNum > 0)) {
    return res.status(400).json({ error: "address, energy>0, hours>0 required" });
  }
  if (energyNum > (await availableEnergy())) {
    return res.status(409).json({ error: "insufficient delegator energy" });
  }
  const priceSun = Math.ceil(
    (await marketPricePerEnergySun()) * energyNum * (hoursNum / 24)
  );
  res.json({
    address, energy: energyNum, hours: hoursNum, priceSun,
    priceTrx: priceSun / 1e6,
    expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
  });
});

app.post("/delegate", async (req, res) => {
  const { address, energy, hours, idempotencyKey } = req.body ?? {};
  if (!isTronAddress(address) || !(Number(energy) > 0)) {
    return res.status(400).json({ error: "valid address and energy required" });
  }
  if (idempotencyKey && idempotency.has(idempotencyKey)) {
    return res.json(orders.get(idempotency.get(idempotencyKey)));
  }
  // Re-validate price at execution time; quotes expire for a reason.
  const priceSun = Math.ceil(
    (await marketPricePerEnergySun()) * Number(energy) * (Number(hours ?? 24) / 24)
  );
  const order = {
    id: crypto.randomUUID(),
    address, energy: Number(energy), hours: Number(hours ?? 24),
    priceSun, status: "pending",
    reclaimAt: new Date(Date.now() + Number(hours ?? 24) * 3600_000).toISOString(),
  };
  orders.set(order.id, order);
  if (idempotencyKey) idempotency.set(idempotencyKey, order.id);
  // Production: sign + broadcast delegateResource tx, then status="delegated",
  // and schedule reclaim (undelegateResource) at reclaimAt.
  res.status(201).json(order);
});

app.get("/orders/:id", (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).json({ error: "not found" });
  res.json(order);
});

app.listen(process.env.PORT ?? 3000, () =>
  console.log("tron-energy-api listening"));
