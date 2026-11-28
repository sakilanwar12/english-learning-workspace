"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Chip,
  Input,
  Spinner,
  toast,
} from "@heroui/react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserRound,
  Users,
  UserX,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField } from "@/components/ui/select-field";
import { EmptyState, InlineError } from "@/components/ui/states";
import { useCurrentUser } from "@/components/layout/user-context";
import { apiFetch, apiFetchWithMeta, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type { PaginationMeta } from "@/types/domain";

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "disabled";
  avatar?: string;
  createdAt: string;
  updatedAt: string;
};

type PendingAction = {
  user: AdminUser;
  action: "promote" | "demote" | "disable" | "enable";
};

const actionCopy: Record<
  PendingAction["action"],
  { title: string; description: string; confirmLabel: string }
> = {
  promote: {
    title: "Give admin access?",
    description:
      "This user will be able to manage content, users, categories and platform settings.",
    confirmLabel: "Make admin",
  },
  demote: {
    title: "Remove admin access?",
    description:
      "This user will keep their personal workspace but lose access to the admin console.",
    confirmLabel: "Make user",
  },
  disable: {
    title: "Disable this account?",
    description:
      "The user will be signed out and unable to sign in until the account is enabled again. Their data is preserved.",
    confirmLabel: "Disable account",
  },
  enable: {
    title: "Enable this account?",
    description:
      "The user will be able to sign in again with their existing credentials.",
    confirmLabel: "Enable account",
  },
};

export default function AdminUsersPage() {
  const currentUser = useCurrentUser();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (role) params.set("role", role);
    if (status) params.set("status", status);
    try {
      const result = await apiFetchWithMeta<AdminUser[], PaginationMeta>(
        `/api/v1/admin/users?${params.toString()}`,
      );
      setUsers(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Users could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, role, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function applyAction() {
    if (!pending) return;
    const { user, action } = pending;
    const payload =
      action === "promote" || action === "demote"
        ? { role: action === "promote" ? "admin" : "user", status: user.status }
        : {
            role: user.role,
            status: action === "enable" ? "active" : "disabled",
          };
    setWorking(true);
    try {
      await apiFetch(`/api/v1/admin/users/${user._id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      toast.success("User updated");
      setPending(null);
      await load();
    } catch (err) {
      toast.danger("Could not update user", {
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
      });
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Users"
        description="Manage account access and administrator roles. Disabling an account preserves all of its learning data."
        actions={
          <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs">
            <Users className="size-3.5 text-accent" />
            <span className="font-semibold text-foreground">
              {meta?.total ?? "—"}
            </span>
            <span className="text-muted">total users</span>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            aria-label="Search users"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <div className="sm:w-[150px]">
            <SelectField
              value={role || "all"}
              onChange={(value) => {
                setRole(value === "all" ? "" : value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All roles" },
                { value: "user", label: "Users" },
                { value: "admin", label: "Admins" },
              ]}
            />
          </div>
          <div className="sm:w-[155px]">
            <SelectField
              value={status || "all"}
              onChange={(value) => {
                setStatus(value === "all" ? "" : value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </div>
        </div>
      </div>

      {error && <InlineError message={error} />}

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="No users match this view"
          description="Try clearing the search or filters."
          action={
            <Button
              variant="outline"
              onPress={() => {
                setSearchInput("");
                setSearch("");
                setRole("");
                setStatus("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-2xl">
            <div className="hidden grid-cols-[1fr_100px_100px_110px_230px] items-center gap-3 border-b border-border bg-surface-secondary/40 px-4 py-2.5 text-[9px] font-bold uppercase tracking-wider text-muted lg:grid">
              <span>User</span>
              <span>Role</span>
              <span>Status</span>
              <span>Joined</span>
              <span className="text-right">Manage</span>
            </div>
            <div className="divide-y divide-separator">
              {users.map((user) => {
                const isSelf = user._id === currentUser.id;
                return (
                  <div
                    key={user._id}
                    className="grid gap-3 px-4 py-3 lg:grid-cols-[1fr_100px_100px_110px_230px] lg:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-accent-soft text-[11px] font-semibold text-accent">
                        {user.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={user.avatar} alt="" className="size-full object-cover" />
                        ) : (
                          user.name[0]?.toUpperCase() || "?"
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-foreground">
                          {user.name}
                          {isSelf && (
                            <span className="rounded bg-accent-soft px-1 py-0.5 text-[8px] font-bold uppercase text-accent">
                              You
                            </span>
                          )}
                        </p>
                        <p className="truncate text-[10px] text-muted">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={user.role === "admin" ? "accent" : "default"}
                      >
                        {user.role === "admin" ? (
                          <ShieldCheck className="size-3" />
                        ) : (
                          <UserRound className="size-3" />
                        )}
                        {user.role}
                      </Chip>
                    </div>
                    <div>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={user.status === "active" ? "success" : "danger"}
                      >
                        {user.status}
                      </Chip>
                    </div>
                    <span className="text-[10px] text-muted">
                      {formatDate(user.createdAt, "MMM d, yyyy")}
                    </span>
                    <div className="flex flex-wrap gap-1 lg:justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        isDisabled={isSelf}
                        onPress={() =>
                          setPending({
                            user,
                            action: user.role === "admin" ? "demote" : "promote",
                          })
                        }
                      >
                        {user.role === "admin" ? (
                          <>
                            <ShieldOff className="size-3.5" /> Remove admin
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="size-3.5" /> Make admin
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        isDisabled={isSelf}
                        className={
                          user.status === "active"
                            ? "text-danger hover:bg-danger-soft"
                            : "text-success hover:bg-success-soft"
                        }
                        onPress={() =>
                          setPending({
                            user,
                            action: user.status === "active" ? "disable" : "enable",
                          })
                        }
                      >
                        {user.status === "active" ? (
                          <>
                            <UserX className="size-3.5" /> Disable
                          </>
                        ) : (
                          <>
                            <UserCheck className="size-3.5" /> Enable
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {meta && meta.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button
                isIconOnly
                size="sm"
                variant="outline"
                aria-label="Previous page"
                isDisabled={page <= 1}
                onPress={() => setPage((value) => value - 1)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="text-[11px] text-muted">
                {meta.page} / {meta.pages}
              </span>
              <Button
                isIconOnly
                size="sm"
                variant="outline"
                aria-label="Next page"
                isDisabled={page >= meta.pages}
                onPress={() => setPage((value) => value + 1)}
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </>
      )}

      <p className="mt-3 text-[10px] leading-5 text-muted">
        You cannot remove your own admin access or disable your own account. At
        least one active administrator must always remain.
      </p>

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? actionCopy[pending.action].title : "Confirm action"}
        description={
          pending
            ? `${actionCopy[pending.action].description} (${pending.user.email})`
            : ""
        }
        confirmLabel={
          pending ? actionCopy[pending.action].confirmLabel : "Confirm"
        }
        onConfirm={applyAction}
        loading={working}
      />
    </>
  );
}
