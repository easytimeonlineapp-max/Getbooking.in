export type Paise = bigint & { readonly __brand: "Paise" };

export function paise(value: bigint): Paise {
  if (value < 0n) throw new RangeError("Money cannot be negative");
  return value as Paise;
}

export function addPaise(...values: readonly Paise[]): Paise {
  return paise(values.reduce((sum, value) => sum + value, 0n));
}

export function percentageHalfUp(amount: Paise, basisPoints: number): Paise {
  if (!Number.isInteger(basisPoints) || basisPoints < 0)
    throw new RangeError("Basis points must be a non-negative integer");
  return paise((amount * BigInt(basisPoints) + 5_000n) / 10_000n);
}

export function serializePaise(value: Paise): string {
  return value.toString(10);
}

