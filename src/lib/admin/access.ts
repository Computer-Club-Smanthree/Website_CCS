/**
 * UI visibility rules for the admin workspace. The server API still enforces the
 * same permissions; these helpers only keep navigation and screens honest.
 */
export function canViewAdminPath(roles: readonly string[], pathname: string): boolean {
  if (roles.includes("administrator")) return true;
  if (pathname === "/admin" || pathname === "/admin/" || pathname.startsWith("/admin/overview"))
    return true;
  if (pathname.startsWith("/admin/recruitment")) return roles.includes("recruitment_manager");
  return roles.includes("content_manager");
}
