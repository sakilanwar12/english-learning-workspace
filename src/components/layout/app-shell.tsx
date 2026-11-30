"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Avatar,
  Button,
  Dropdown,
  Tooltip,
} from "@heroui/react";
import {
  BarChart3,
  BookOpen,
  Bookmark,
  ChevronDown,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Layers,
  Library,
  LogOut,
  Menu,
  NotebookPen,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { apiFetch } from "@/lib/client-api";
import { cn, initials } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";
import { UserProvider } from "@/components/layout/user-context";

type NavChild = { label: string; href: string };
type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavChild[];
};

const workspaceNav: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Learn",
    items: [
      {
        label: "My Vocabulary",
        href: "/vocabulary",
        icon: BookOpen,
        children: [
          { label: "All words", href: "/vocabulary" },
          { label: "Collections", href: "/collections" },
        ],
      },
      {
        label: "Grammar Notebook",
        href: "/grammar",
        icon: NotebookPen,
        children: [
          { label: "All notes", href: "/grammar" },
          { label: "Categories", href: "/grammar/categories" },
        ],
      },
      { label: "Explore", href: "/explore", icon: Compass },
      { label: "Revision", href: "/revision", icon: GraduationCap },
    ],
  },
  {
    label: "Personal",
    items: [
      { label: "My Progress", href: "/progress", icon: BarChart3 },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

const adminNav: { label: string; items: NavItem[] }[] = [
  {
    label: "Administration",
    items: [
      { label: "Admin Dashboard", href: "/admin", icon: LayoutDashboard },
      { label: "Vocabulary", href: "/admin/vocabulary", icon: Library },
      { label: "Vocabulary Sets", href: "/admin/vocabulary", icon: Layers },
      { label: "Grammar", href: "/admin/grammar", icon: NotebookPen },
      { label: "Categories", href: "/admin/categories", icon: Bookmark },
      { label: "Tags", href: "/admin/tags", icon: Sparkles },
      { label: "Users", href: "/admin/users", icon: UserRound },
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

const mobilePrimary = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/vocabulary", label: "Words", icon: BookOpen },
  { href: "/revision", label: "Review", icon: GraduationCap },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(
    pathname.startsWith("/grammar") ? "Grammar Notebook" : "My Vocabulary",
  );
  const isAdmin = pathname.startsWith("/admin");
  const navGroups = isAdmin && user.role === "admin" ? adminNav : workspaceNav;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  async function signOut() {
    setSigningOut(true);
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-border bg-surface lg:flex lg:flex-col">
        <div className="flex h-[76px] items-center px-6">
          <Link href={isAdmin ? "/admin" : "/dashboard"}>
            <BrandMark />
          </Link>
        </div>

        <div className="px-3.5 pb-3">
          <Button
            fullWidth
            size="md"
            onPress={() =>
              (window.location.href = isAdmin
                ? "/admin/vocabulary"
                : "/vocabulary?add=1")
            }
          >
            <Plus className="size-4" />
            {isAdmin ? "New learning content" : "Quick add word"}
          </Button>
        </div>

        <nav
          aria-label={isAdmin ? "Admin navigation" : "Workspace navigation"}
          className="flex-1 overflow-y-auto px-3 py-2"
        >
          {navGroups.map((group) => (
            <div key={group.label} className="mb-2">
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      item.href !== "/admin" &&
                      pathname.startsWith(`${item.href}/`));
                  const hasChildren = !!item.children?.length && !isAdmin;
                  const open = expanded === item.label;
                  const Icon = item.icon;
                  const rowClass = cn(
                    "group flex w-full min-w-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-surface-secondary hover:text-foreground",
                  );

                  if (hasChildren) {
                    return (
                      <div key={`${item.href}-${item.label}`}>
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() =>
                            setExpanded((value) =>
                              value === item.label ? null : item.label,
                            )
                          }
                          className={rowClass}
                        >
                          <Icon className="size-[17px] shrink-0" />
                          <span className="truncate">{item.label}</span>
                          <ChevronDown
                            className={cn(
                              "ml-auto size-3.5 shrink-0 transition-transform",
                              open && "rotate-180",
                            )}
                          />
                        </button>
                        {open && (
                          <div className="ml-[27px] mt-0.5 space-y-0.5 border-l border-border pl-3">
                            {item.children?.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                className={cn(
                                  "block rounded-md px-2.5 py-1.5 text-[12px] transition-colors",
                                  pathname === child.href
                                    ? "font-semibold text-accent"
                                    : "text-muted hover:text-foreground",
                                )}
                              >
                                {child.label}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={`${item.href}-${item.label}`}
                      href={item.href}
                      className={rowClass}
                    >
                      <Icon className="size-[17px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          {user.role === "admin" && (
            <Link
              href={isAdmin ? "/dashboard" : "/admin"}
              className="mb-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] font-medium text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
            >
              {isAdmin ? (
                <>
                  <Library className="size-4" /> Back to workspace
                </>
              ) : (
                <>
                  <ShieldCheck className="size-4" /> Admin console
                </>
              )}
            </Link>
          )}
          <div className="mt-1 flex items-center gap-2.5 rounded-xl bg-surface-secondary/70 p-2.5">
            <Avatar size="sm" color="accent">
              {user.avatar ? <Avatar.Image src={user.avatar} alt={user.name} /> : null}
              <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-muted">{user.email}</p>
            </div>
            <Tooltip delay={300}>
              <Tooltip.Trigger>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="Sign out"
                  isDisabled={signingOut}
                  onPress={signOut}
                >
                  <LogOut className="size-3.5" />
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content>Sign out</Tooltip.Content>
            </Tooltip>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-border/80 bg-surface px-4 sm:px-6 lg:h-[68px] lg:px-8">
          <div className="flex items-center gap-2">
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              className="lg:hidden"
              aria-label="Open navigation"
              onPress={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <span className="lg:hidden">
              <BrandMark compact />
            </span>
            <div className="hidden items-center gap-2 text-xs text-muted lg:flex">
              <span className="inline-flex size-1.5 rounded-full bg-success" />
              <span>
                {isAdmin && user.role === "admin"
                  ? "Admin workspace"
                  : "Personal workspace"}
              </span>
              <span className="text-border">/</span>
              <span className="font-medium text-foreground">
                {sectionLabel(pathname)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Link
              href="/revision"
              className="mr-1 hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-muted transition-colors hover:border-accent/30 hover:text-accent sm:flex"
            >
              <GraduationCap className="size-3.5" />
              Review due words
            </Link>
            <UserMenu user={user} isAdmin={isAdmin} signingOut={signingOut} onSignOut={signOut} />
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12"
        >
          <UserProvider user={user}>{children}</UserProvider>
        </main>
      </div>

      <nav
        aria-label="Mobile primary navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5">
          {mobilePrimary.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[60px] flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  active ? "text-accent" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-10 items-center justify-center rounded-full",
                    active && "bg-accent-soft",
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex min-h-[60px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full">
              <Menu className="size-[18px]" />
            </span>
            More
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col border-r border-border bg-surface shadow-2xl">
            <div className="flex h-[68px] items-center justify-between px-5">
              <BrandMark />
              <Button
                isIconOnly
                variant="ghost"
                size="sm"
                aria-label="Close menu"
                onPress={() => setMobileOpen(false)}
              >
                <X className="size-5" />
              </Button>
            </div>
            <div className="flex items-center gap-3 border-y border-border px-5 py-3.5">
              <Avatar size="sm" color="accent">
                {user.avatar ? <Avatar.Image src={user.avatar} alt={user.name} /> : null}
                <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-[11px] text-muted">{user.email}</p>
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {navGroups.map((group) => (
                <div key={group.label} className="mb-2">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const hasChildren = !!item.children?.length && !isAdmin;
                    const open = expanded === item.label;
                    const rowClass =
                      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-secondary hover:text-foreground";

                    if (hasChildren) {
                      return (
                        <div key={`${item.href}-${item.label}`}>
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() =>
                              setExpanded((value) =>
                                value === item.label ? null : item.label,
                              )
                            }
                            className={rowClass}
                          >
                            <Icon className="size-[17px]" />
                            <span className="truncate">{item.label}</span>
                            <ChevronDown
                              className={cn(
                                "ml-auto size-3.5 shrink-0 transition-transform",
                                open && "rotate-180",
                              )}
                            />
                          </button>
                          {open && (
                            <div className="ml-[27px] mt-0.5 space-y-0.5 border-l border-border pl-3">
                              {item.children?.map((child) => (
                                <Link
                                  key={child.href}
                                  href={child.href}
                                  className="block rounded-md px-2.5 py-1.5 text-[13px] text-muted hover:text-foreground"
                                >
                                  {child.label}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={`${item.href}-${item.label}`}
                        href={item.href}
                        className={rowClass}
                      >
                        <Icon className="size-[17px]" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
              {user.role === "admin" && (
                <Link
                  href={isAdmin ? "/dashboard" : "/admin"}
                  className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-accent"
                >
                  <ShieldCheck className="size-[17px]" />
                  {isAdmin ? "Back to workspace" : "Admin console"}
                </Link>
              )}
            </nav>
            <div className="border-t border-border p-4">
              <Button
                variant="outline"
                fullWidth
                onPress={signOut}
                isDisabled={signingOut}
              >
                <LogOut className="size-4" /> Sign out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function UserMenu({
  user,
  isAdmin,
  signingOut,
  onSignOut,
}: {
  user: SessionUser;
  isAdmin: boolean;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const router = useRouter();

  return (
    <Dropdown>
      <Button
        isIconOnly
        variant="ghost"
        aria-label="Open account menu"
        className="ml-1 rounded-full p-0.5 ring-offset-2 ring-offset-background transition-shadow hover:ring-2 hover:ring-accent/20"
      >
        <Avatar size="sm" color="accent">
          {user.avatar ? <Avatar.Image src={user.avatar} alt={user.name} /> : null}
          <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
        </Avatar>
      </Button>
      <Dropdown.Popover placement="bottom right" className="min-w-[230px]">
        <div className="border-b border-border px-3.5 pb-3 pt-1">
          <p className="text-sm font-semibold text-foreground">{user.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted">{user.email}</p>
          <span className="mt-2 inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent">
            {user.role} account
          </span>
        </div>
        <Dropdown.Menu
          aria-label="Account actions"
          onAction={(key) => {
            if (key === "settings") router.push("/settings");
            if (key === "progress") router.push("/progress");
            if (key === "admin") router.push(isAdmin ? "/dashboard" : "/admin");
            if (key === "logout") onSignOut();
          }}
        >
          <Dropdown.Item id="progress" textValue="My progress">
            <BarChart3 className="size-4" /> My progress
          </Dropdown.Item>
          <Dropdown.Item id="settings" textValue="Settings">
            <Settings className="size-4" /> Settings
          </Dropdown.Item>
          {user.role === "admin" && (
            <Dropdown.Item id="admin" textValue="Admin console">
              <ShieldCheck className="size-4" />{" "}
              {isAdmin ? "Back to workspace" : "Admin console"}
            </Dropdown.Item>
          )}
          <Dropdown.Item
            id="logout"
            textValue="Sign out"
            isDisabled={signingOut}
            className="text-danger"
          >
            <LogOut className="size-4" /> Sign out
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function sectionLabel(pathname: string) {
  if (pathname.startsWith("/admin")) return "Admin";
  if (pathname.startsWith("/vocabulary")) return "My Vocabulary";
  if (pathname.startsWith("/grammar")) return "Grammar Notebook";
  if (pathname.startsWith("/collections")) return "Collections";
  if (pathname.startsWith("/explore")) return "Explore";
  if (pathname.startsWith("/revision")) return "Revision";
  if (pathname.startsWith("/progress")) return "My Progress";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Dashboard";
}
