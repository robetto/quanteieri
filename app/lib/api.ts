// Indirizzo dell'API: impostalo in .env con EXPO_PUBLIC_API_URL.
// Dall'emulatore Android il PC si raggiunge con 10.0.2.2.
const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api/v1';

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json() as Promise<T>;
}
