/** Decimal number in Danish format: 2.5 -> "2,5". */
export const num = (n: number) => String(n).replace(".", ",");

/** Millimetres as metres in Danish format: 2500 -> "2,5 m". */
export const metres = (mm: number) => `${num(mm / 1000)} m`;
