/** URLSearchParams is not available in the mini program runtime */
export function toQuery(o: Record<string, string | number | boolean | undefined | null>): string {
  return Object.entries(o)
    .filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
}
