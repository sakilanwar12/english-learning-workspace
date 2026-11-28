"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, Chip, Spinner } from "@heroui/react";
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  FileText,
  Layers,
  Plus,
  Target,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ErrorState, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { formatDate } from "@/lib/utils";
import type { AdminOverview } from "@/types/domain";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await apiFetch<AdminOverview>("/api/v1/admin/overview"));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The admin overview could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const weekly = useMemo(() => {
    if (!data) return [];
    return Array.from({ length: 7 }, (_, index) => {
      const date = subDays(new Date(), 6 - index);
      const key = format(date, "yyyy-MM-dd");
      return {
        label: format(date, "EEE"),
        users: data.weekly.users.find((entry) => entry._id === key)?.count || 0,
        content: data.weekly.content.find((entry) => entry._id === key)?.count || 0,
      };
    });
  }, [data]);

  if (loading) return <PageSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Admin overview unavailable"
        description={error || "Please try again."}
        action={<Button onPress={load}>Try again</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Administrator"
        title="Admin overview"
        description="Platform activity, learning content health and the people using the workspace."
        actions={
          <>
            <Link href="/admin/reports">
              <Button variant="outline">
                <Target className="size-4" /> Reports
              </Button>
            </Link>
            <Link href="/admin/vocabulary/new">
              <Button>
                <Plus className="size-4" /> New content
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={data.stats.totalUsers}
          hint={`${data.stats.activeUsers} active · ${data.stats.adminUsers} admins`}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Content pieces"
          value={data.stats.totalContent}
          hint={`${data.stats.publishedContent} published · ${data.stats.draftContent} drafts`}
          icon={<Layers className="size-4" />}
        />
        <StatCard
          label="Published words"
          value={data.stats.vocabularyItems}
          hint="Across all vocabulary sets"
          icon={<BookOpen className="size-4" />}
        />
        <StatCard
          label="Library activity"
          value={data.stats.savedCount}
          hint={`${data.stats.reviewCount} personal reviews`}
          icon={<Bookmark className="size-4" />}
        />
      </div>

      {data.stats.draftContent > 0 && (
        <div className="mt-4 flex flex-col items-start justify-between gap-2 rounded-xl border border-warning/20 bg-warning-soft/70 px-4 py-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold text-warning-soft-foreground">
              {data.stats.draftContent} draft
              {data.stats.draftContent === 1 ? "" : "s"} waiting to be published
            </p>
            <p className="mt-0.5 text-[10px] text-warning-soft-foreground/70">
              Draft content is invisible to learners until you publish it.
            </p>
          </div>
          <Link href="/admin/vocabulary">
            <Button size="sm" variant="outline">
              Review drafts <ArrowUpRight className="size-3.5" />
            </Button>
          </Link>
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <section className="surface-card rounded-2xl p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                New this week
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Users and learning content created in the last seven days
              </p>
            </div>
            <Chip size="sm" variant="soft" color="accent">
              Last 7 days
            </Chip>
          </div>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} barGap={2}>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                    fontSize: 11,
                  }}
                  cursor={{ fill: "var(--surface-secondary)", opacity: 0.5 }}
                />
                <Bar
                  dataKey="users"
                  name="Users"
                  fill="var(--accent)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="content"
                  name="Content"
                  fill="#16A34A"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[10px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-accent" /> New users
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-[#16A34A]" /> New content
            </span>
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Recent users</h2>
              <p className="mt-0.5 text-[11px] text-muted">Newest accounts</p>
            </div>
            <Link
              href="/admin/users"
              className="text-[10px] font-semibold text-accent hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-separator">
            {data.recentUsers.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No users have registered yet.
              </p>
            ) : (
              data.recentUsers.map((user) => (
                <div key={user._id} className="flex items-center gap-3 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-accent-soft text-[11px] font-semibold text-accent">
                    {user.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatar}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      user.name[0]?.toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-foreground">
                      {user.name}
                    </p>
                    <p className="truncate text-[10px] text-muted">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <Chip
                      size="sm"
                      variant="soft"
                      color={user.role === "admin" ? "accent" : "default"}
                    >
                      {user.role}
                    </Chip>
                    <p className="mt-0.5 text-[9px] text-muted">
                      {formatDate(user.createdAt, "MMM d")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <section className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recently updated content
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Latest changes across sets and guides
              </p>
            </div>
            <Link
              href="/admin/grammar"
              className="text-[10px] font-semibold text-accent hover:underline"
            >
              Manage content
            </Link>
          </div>
          <div className="mt-3 divide-y divide-separator">
            {data.recentContent.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-[11px] text-muted">
                  No learning content has been created yet.
                </p>
                <Link href="/admin/vocabulary/new" className="mt-2 inline-block">
                  <Button size="sm" variant="outline">
                    <Plus className="size-3.5" /> Create content
                  </Button>
                </Link>
              </div>
            ) : (
              data.recentContent.map((content) => (
                <Link
                  key={content._id}
                  href={`/admin/${content.contentType}/${content._id}`}
                  className="flex items-center gap-3 py-2.5"
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                      content.contentType === "vocabulary"
                        ? "bg-accent-soft text-accent"
                        : "bg-[#E7F4EC] text-[#167A55] dark:bg-[#173424] dark:text-[#86efac]"
                    }`}
                  >
                    {content.contentType === "vocabulary" ? (
                      <BookOpen className="size-4" />
                    ) : (
                      <FileText className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-foreground">
                      {content.title}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      {content.category} · {content.difficulty}
                    </p>
                  </div>
                  <div className="text-right">
                    <Chip
                      size="sm"
                      variant="soft"
                      color={content.status === "published" ? "success" : "warning"}
                    >
                      {content.status}
                    </Chip>
                    <p className="mt-0.5 text-[9px] text-muted">
                      {formatDate(content.updatedAt, "MMM d")}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground">Most saved</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Content learners bookmark most often
          </p>
          <div className="mt-3 space-y-2">
            {data.topSaved.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No bookmarks yet. Publish content to get started.
              </p>
            ) : (
              data.topSaved.map((entry, index) => {
                const content = entry.content[0];
                return (
                  <div
                    key={entry._id}
                    className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-foreground">
                        {content?.title || "Deleted content"}
                      </p>
                      <p className="truncate text-[9px] text-muted">
                        {content ? `${content.category} · ${content.contentType}` : "—"}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] text-muted">
                      <Bookmark className="size-3" /> {entry.saves}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {loading && (
        <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted">
          <Spinner size="sm" /> Refreshing
        </p>
      )}
    </>
  );
}
