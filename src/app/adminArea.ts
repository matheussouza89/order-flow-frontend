export function isAdminArea(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}
