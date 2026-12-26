// Preview frames are srcdoc documents and inherit this policy, so custom HTML cannot run scripts even if a sandbox is missed.
const PAGE_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: http: data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ")

export function withEditorHeaders(pathname: string, response: Response): Response {
  const headers = new Headers(response.headers)
  headers.set("x-content-type-options", "nosniff")
  headers.set("referrer-policy", "no-referrer")
  const hashed = pathname.includes("/assets/") && (response.ok || response.status === 304)
  headers.set("cache-control", hashed ? "public, max-age=31536000, immutable" : "no-cache")
  if (!hashed) headers.set("content-security-policy", PAGE_POLICY)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
