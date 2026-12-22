// Prize values in the API are euros per série of €200 (a décimo is €20).
const SERIE_EUROS = 200;

export function normalize(input) {
  const text = String(input).trim();
  return /^\d{1,5}$/.test(text) ? text.padStart(5, "0") : null;
}

export function check(number, stake, results, status) {
  // A list from another year than the current draw says nothing about this one.
  if (Number(results.year) !== status.year || status.status === 0) {
    return { state: "pending", euros: 0 };
  }
  // The API drops leading zeros: 00091 is listed as "91".
  const perSerie = Number(results[String(Number(number))] ?? 0);
  if (perSerie > 0) {
    return { state: "won", euros: (perSerie * stake) / SERIE_EUROS };
  }
  return { state: status.status === 1 ? "none-yet" : "none", euros: 0 };
}
