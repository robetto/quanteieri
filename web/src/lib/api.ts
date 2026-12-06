// Indirizzo dell'API: in sviluppo il proxy di Vite, in produzione lo stesso dominio.
const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json() as Promise<T>
}
