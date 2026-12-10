// x-real-ip is only trustworthy behind a proxy that overwrites it; otherwise a client can send
// its own. x-forwarded-for is not read: its leftmost token is client-controlled.
export function clientIp(request: Request): string | undefined {
  return request.headers.get("x-real-ip")?.trim() || undefined;
}
