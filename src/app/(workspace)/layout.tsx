import { AppShell } from "@/components/layout/app-shell";
import { requirePageUser } from "@/lib/auth";

export default async function WorkspaceLayout({ children }: LayoutProps<"/">) {
  const user = await requirePageUser("/dashboard");
  return <AppShell user={user}>{children}</AppShell>;
}
