import { Redirect } from "expo-router";
import { useAuth } from "@/providers/AuthProvider";

export default function Index() {
  const { authenticated } = useAuth();
  return <Redirect href={authenticated ? "/dashboard" : "/sign-in"} />;
}
