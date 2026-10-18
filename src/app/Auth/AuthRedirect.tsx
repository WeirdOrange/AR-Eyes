export function pathFromState(state: unknown, fallback: string): string {
    const from = (state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
    if (!from?.pathname) return fallback;
 
    if (/^\/(auth|update-password)\/?$/i.test(from.pathname)) return fallback;
 
    return `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
}