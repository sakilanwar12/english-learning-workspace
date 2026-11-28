"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, Chip, Spinner } from "@heroui/react";
import {
  BarChart3,
  BookOpen,
  Bookmark,
  FileText,
  GraduationCap,
  Printer,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ErrorState, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type { AdminOverview } from "@/types/domain";

type Reports = {
  totals: {
    users: number;
    personalWords: number;
    grammarNotes: number;
    reviews: number;
    saved: number;
    vocabularyItems: number;
    contentTotal: number;
  };
  contentByCategory: Array<{ _id: string; total: number; published: number }>;
  contentByDifficulty: Array<{ _id: string; count: number }>;
  topSaved: Array<{
    _id: string;
    saves: number;
    content: Array<{ title: string; category: string }>;
  }>;
  daily: Array<{ _id: string; reviews: number; words: number; grammar: number }>;
  userGrowth: Array<{ _id: string; count: number }>;
};

const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 11,
  color: "var(--foreground)",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "#16A34A",
  intermediate: "#5610A5",
  advanced: "#D97706",
};

export default function AdminReportsPage() {
  const [data, setData] = useState<Reports | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [reports, overviewData] = await Promise.all([
        apiFetch<Reports>("/api/v1/admin/reports"),
        apiFetch<AdminOverview>("/api/v1/admin/overview"),
      ]);
      setData(reports);
      setOverview(overviewData);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Reports could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const daily = useMemo(() => {
    if (!data) return [];
    return Array.from({ length: 14 }, (_, index) => {
      const date = subDays(new Date(), 13 - index);
      const key = format(date, "yyyy-MM-dd");
      const record = data.daily.find((item) => item._id === key);
      return {
        label: format(date, "MMM d"),
        reviews: record?.reviews || 0,
        words: record?.words || 0,
        grammar: record?.grammar || 0,
      };
    });
  }, [data]);

  const growth = useMemo(() => {
    if (!data) return [];
    return Array.from({ length: 14 }, (_, index) => {
      const date = subDays(new Date(), 13 - index);
      const key = format(date, "yyyy-MM-dd");
      return {
        label: format(date, "MMM d"),
        users: data.userGrowth.find((item) => item._id === key)?.count || 0,
      };
    });
  }, [data]);

  if (loading) return <PageSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Reports unavailable"
        description={error || "Please try again."}
        action={<Button onPress={load}>Try again</Button>}
      />
    );
  }

  const publishedRatio =
    data.totals.contentTotal > 0
      ? Math.round(
          ((overview?.stats.publishedContent || 0) / data.totals.contentTotal) *
            100,
        )
      : 0;

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Aggregate platform metrics for content strategy and learner engagement. No personal learning content is exposed."
        actions={
          <Button variant="outline" onPress={() => window.print()}>
            <Printer className="size-4" /> Print report
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Registered users"
          value={data.totals.users}
          hint={`${overview?.stats.activeUsers ?? 0} active accounts`}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Personal words"
          value={data.totals.personalWords}
          hint={`${data.totals.grammarNotes} personal grammar notes`}
          icon={<BookOpen className="size-4" />}
        />
        <StatCard
          label="Reviews completed"
          value={data.totals.reviews}
          hint="Across all learner accounts"
          icon={<GraduationCap className="size-4" />}
        />
        <StatCard
          label="Content bookmarks"
          value={data.totals.saved}
          hint={`${data.totals.contentTotal} content pieces`}
          icon={<Bookmark className="size-4" />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="surface-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Learner activity — 14 days
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Words added, grammar notes written and reviews completed across all
            users
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily}>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 9, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  interval={1}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 9, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  wrapperStyle={{ fontSize: 10, color: "var(--muted)" }}
                  iconSize={8}
                />
                <Bar
                  dataKey="words"
                  name="Words"
                  stackId="activity"
                  fill="var(--accent)"
                  radius={[2, 2, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="grammar"
                  name="Grammar"
                  stackId="activity"
                  fill="#16A34A"
                  maxBarSize={24}
                />
                <Line
                  type="monotone"
                  dataKey="reviews"
                  name="Reviews"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Content publishing
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Distribution of admin learning content
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
            <div>
              <p className="text-[10px] text-muted">Published</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">
                {overview?.stats.publishedContent ?? 0}
                <span className="text-[10px] font-normal text-muted">
                  {" "}/ {data.totals.contentTotal}
                </span>
              </p>
            </div>
            <Chip size="sm" variant="soft" color="accent">
              {publishedRatio}% live
            </Chip>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-secondary">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${publishedRatio}%` }}
            />
          </div>
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted">Vocabulary items</span>
              <span className="font-semibold text-foreground">
                {data.totals.vocabularyItems}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted">Draft content</span>
              <span className="font-semibold text-foreground">
                {overview?.stats.draftContent ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted">Review records</span>
              <span className="font-semibold text-foreground">
                {data.totals.reviews}
              </span>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className="surface-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Content by category
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Total and published pieces per category
          </p>
          {data.contentByCategory.length === 0 ? (
            <p className="py-12 text-center text-[11px] text-muted">
              No learning content has been created yet.
            </p>
          ) : (
            <div
              className="mt-3 w-full"
              style={{
                height: Math.max(
                  200,
                  Math.min(340, data.contentByCategory.slice(0, 8).length * 42),
                ),
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.contentByCategory.slice(0, 8)}
                  layout="vertical"
                  margin={{ left: 4, right: 12, top: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="var(--border)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 9, fill: "var(--muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="_id"
                    width={130}
                    tick={{ fontSize: 9, fill: "var(--muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="total"
                    name="Total"
                    fill="var(--accent-light, #E6D5F5)"
                    radius={[0, 3, 3, 0]}
                    maxBarSize={14}
                  />
                  <Bar
                    dataKey="published"
                    name="Published"
                    fill="var(--accent)"
                    radius={[0, 3, 3, 0]}
                    maxBarSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Difficulty mix
            </h2>
            <div className="mt-2 h-[150px]">
              {data.contentByDifficulty.length === 0 ? (
                <p className="flex h-full items-center justify-center text-[11px] text-muted">
                  No content yet.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.contentByDifficulty}
                      dataKey="count"
                      nameKey="_id"
                      innerRadius={38}
                      outerRadius={58}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {data.contentByDifficulty.map((entry) => (
                        <Cell
                          key={entry._id}
                          fill={DIFFICULTY_COLORS[entry._id] || "var(--accent)"}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {data.contentByDifficulty.map((entry) => (
                <span
                  key={entry._id}
                  className="flex items-center gap-1 text-[9px] capitalize text-muted"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{
                      background: DIFFICULTY_COLORS[entry._id] || "var(--accent)",
                    }}
                  />
                  {entry._id} ({entry.count})
                </span>
              ))}
            </div>
          </section>

          <section className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-foreground">
              New users
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">Last 14 days</p>
            <div className="mt-3 h-[130px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growth}>
                  <defs>
                    <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" hide />
                  <YAxis hide allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="users"
                    name="New users"
                    stroke="var(--accent)"
                    fill="url(#growthFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>

      <section className="surface-card mt-5 rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Most bookmarked content
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              What learners find most worth keeping
            </p>
          </div>
          <BarChart3 className="size-4 text-accent" />
        </div>
        {data.topSaved.length === 0 ? (
          <p className="py-10 text-center text-[11px] text-muted">
            No bookmarks yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-separator">
            {data.topSaved.map((entry, index) => (
              <div key={entry._id} className="flex items-center gap-3 py-2.5">
                <span className="flex size-6 items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-foreground">
                    {entry.content[0]?.title || "Deleted content"}
                  </p>
                  <p className="truncate text-[9px] text-muted">
                    {entry.content[0]?.category || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-muted">
                  <span className="flex items-center gap-1">
                    <Bookmark className="size-3" /> {entry.saves}
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="size-3" /> saved
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted">
        <Spinner size="sm" className="opacity-0" />
        Report generated {format(new Date(), "MMMM d, yyyy 'at' h:mm a")}. Metrics
        are live database aggregations.
      </p>
    </>
  );
}
