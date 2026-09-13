export function calculateInventoryTurnoverPercentage(batches = []) {
  const totals = batches.reduce(
    (acc, batch) => {
      const received = Number(batch.quantity || 0);
      const remaining = Number(batch.remainingQuantity || 0);
      const consumed = Math.max(received - remaining, 0);

      acc.received += received;
      acc.consumed += consumed;
      return acc;
    },
    { received: 0, consumed: 0 }
  );

  if (!totals.received) {
    return 0;
  }

  return Math.min((totals.consumed / totals.received) * 100, 100);
}
