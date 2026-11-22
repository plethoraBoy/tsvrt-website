import { Redirect } from "expo-router";
import { MOBILE_MODULES, PRIMARY_TAB_ORDER } from "@/lib/access";
import { useAccess } from "@/providers/AccessProvider";
import { useAuth } from "@/providers/AuthProvider";

export default function Index() {
  const { authenticated } = useAuth();
  const { can, ready, permissions } = useAccess();

  if (!authenticated) return <Redirect href="/sign-in" />;
  if (!ready) return null; // Root boot gate renders the splash until this resolves.
  if (!permissions || permissions.length === 0) return <Redirect href="/access-denied" />;

  const authorized = MOBILE_MODULES.filter((module) => can(module.permission));
  const first = [...authorized].sort(
    (a, b) =>
      (PRIMARY_TAB_ORDER as readonly string[]).indexOf(a.route) -
      (PRIMARY_TAB_ORDER as readonly string[]).indexOf(b.route),
  )[0];

  return <Redirect href={first ? (first.route as never) : "/access-denied"} />;
}
