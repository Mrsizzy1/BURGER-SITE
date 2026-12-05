import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateTotalMinorUnits,
  canTransitionOrderStatus,
  normalizePhone,
  parseMinorUnits,
} from "../src/lib/order-domain";

test("calcule exactement des sous-totaux et frais sans flottants", () => {
  const total = calculateTotalMinorUnits(
    [
      { unitPrice: "12.45", quantity: 2 },
      { unitPrice: "0.55", quantity: 1 },
    ],
    "1.25",
  );
  assert.equal(total, 2670n);
});

test("refuse les montants ambigus et les quantités non entières", () => {
  assert.throws(() => parseMinorUnits("-1.00"), /Montant invalide/);
  assert.throws(() => parseMinorUnits("01.00"), /Montant invalide/);
  assert.throws(
    () => calculateTotalMinorUnits([{ unitPrice: "1.00", quantity: 0 }], "0"),
    /quantité/,
  );
});

test("n'autorise que les transitions prévues du cycle de commande", () => {
  assert.equal(canTransitionOrderStatus("PENDING", "CONFIRMED"), true);
  assert.equal(canTransitionOrderStatus("READY", "COMPLETED"), true);
  assert.equal(canTransitionOrderStatus("COMPLETED", "PREPARING"), false);
  assert.equal(canTransitionOrderStatus("CANCELLED", "CONFIRMED"), false);
});

test("normalise les numéros de téléphone sans perdre l'indicatif", () => {
  assert.equal(normalizePhone("+243 (855) 783-726"), "+243855783726");
});
