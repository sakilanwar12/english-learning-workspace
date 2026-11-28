"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Spinner,
} from "@heroui/react";
import {
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  Flame,
  GraduationCap,
  NotebookPen,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/states";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import type { ProgressData } from "@/types/domain";

const chartTooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 11,
  color: "var(--foreground)",
  boxShadow: "0 8px 20px rgb(32 16 48 / 0.08)",
};

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await apiFetch<ProgressData>("/api/v1/progress"));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your progress could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Progress unavailable"
        description={error || "Please try again."}
        action={<Button onPress={load}>Try again</Button>}
      />
    );
  }

  const activityTotal =
    data.totals.vocabulary + data.totals.grammar + data.totals.reviewed;
  const pieData = [
    { name: "Good + Easy", value: data.accuracy, color: "var(--success)" },
    { name: "Needs work", value: 100 - data.accuracy, color: "var(--surface-tertiary)" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Your learning"
        title="My Progress"
        description="A clear view of what you have built, what you have reviewed, and the habit behind it."
      />

      {activityTotal === 0 ? (
        <EmptyState
          icon={<BarChart3 className="size-5" />}
          title="Your progress starts with one word"
          description="Add vocabulary or write a grammar note. Once you start reviewing, this page will fill with real insights."
          action={
            <Link href="/vocabulary?add=1">
              <Button>Add your first word</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Vocabulary"
              value={data.totals.vocabulary}
              hint="Words in your library"
              icon={<BookOpen className="size-4" />}
            />
            <StatCard
              label="Grammar notes"
              value={data.totals.grammar}
              hint="Rules in your notebook"
              icon={<NotebookPen className="size-4" />}
            />
            <StatCard
              label="Total reviews"
              value={data.totals.reviewed}
              hint={`${data.totals.reviewedToday} reviewed today`}
              icon={<GraduationCap className="size-4" />}
            />
            <StatCard
              label="Due now"
              value={data.totals.due}
              hint="Words waiting for you"
              icon={<Brain className="size-4" />}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <section className="surface-card rounded-2xl p-5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Weekly learning activity
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Words, grammar notes and reviews over the last seven days
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent">
                  <TrendingUp className="size-3" /> {data.weeklyActivity} actions
                </span>
              </div>
              <div className="mt-5 h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekly} barGap={2}>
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
                      contentStyle={chartTooltipStyle}
                      cursor={{ fill: "var(--surface-secondary)", opacity: 0.6 }}
                    />
                    <Bar
                      dataKey="words"
                      name="Words"
                      stackId="a"
                      fill="var(--accent)"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={30}
                    />
                    <Bar
                      dataKey="grammar"
                      name="Grammar"
                      stackId="a"
                      fill="#16A34A"
                      radius={[0, 0, 0, 0]}
                      maxBarSize={30}
                    />
                    <Bar
                      dataKey="reviews"
                      name="Reviews"
                      stackId="a"
                      fill="#D97706"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[10px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-accent" /> Words added
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-[#16A34A]" /> Grammar notes
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-[#D97706]" /> Reviews
                </span>
              </div>
            </section>

            <div className="space-y-5">
              <section className="surface-card rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-foreground">
                  Revision accuracy
                </h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Based on every recall rating you have submitted
                </p>
                <div className="relative mt-2 h-[150px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        innerRadius={52}
                        outerRadius={68}
                        startAngle={90}
                        endAngle={-270}
                        stroke="none"
                        paddingAngle={2}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value) => [`${value}%`, "Accuracy"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[2rem] leading-none text-foreground">
                      {data.accuracy}%
                    </span>
                    <span className="mt-1 text-[9px] uppercase tracking-wider text-muted">
                      accurate
                    </span>
                  </div>
                </div>
                <p className="text-center text-[10px] leading-5 text-muted">
                  Good and Easy responses are counted as successful recall.
                </p>
              </section>

              <div className="grid grid-cols-2 gap-3">
                <div className="surface-card rounded-2xl p-4">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-warning-soft text-warning">
                    <Flame className="size-4" />
                  </span>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {data.streak}
                  </p>
                  <p className="text-[10px] text-muted">day streak</p>
                </div>
                <div className="surface-card rounded-2xl p-4">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
                    <CheckCircle2 className="size-4" />
                  </span>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {data.bestStreak}
                  </p>
                  <p className="text-[10px] text-muted">best streak</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <section className="surface-card rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Last 30 days
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                A wider view of your review rhythm
              </p>
              <div className="mt-4 h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.last30}>
                    <defs>
                      <linearGradient id="reviewGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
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
                      interval={5}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 9, fill: "var(--muted)" }}
                      axisLine={false}
                      tickLine={false}
                      width={22}
                    />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="reviews"
                      name="Reviews"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      fill="url(#reviewGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="surface-card rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <Target className="size-4 text-accent" />
                <h2 className="text-sm font-semibold text-foreground">
                  Today&apos;s goal
                </h2>
              </div>
              <p className="mt-3 font-display text-[2.8rem] leading-none text-foreground">
                {data.totals.reviewedToday}
                <span className="ml-1 font-sans text-sm text-muted">
                  / {data.dailyReviewGoal}
                </span>
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-secondary">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (data.totals.reviewedToday / data.dailyReviewGoal) * 100,
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[10px] leading-5 text-muted">
                {data.totals.reviewedToday >= data.dailyReviewGoal
                  ? "Daily goal complete. Anything else is a bonus."
                  : `${Math.max(
                      0,
                      data.dailyReviewGoal - data.totals.reviewedToday,
                    )} reviews to reach today's goal.`}
              </p>
              <Link href="/revision" className="mt-4 block">
                <Button fullWidth variant={data.totals.due ? "primary" : "outline"}>
                  {data.totals.due ? "Start reviewing" : "Open revision"}
                </Button>
              </Link>
              <div className="mt-3 flex items-center justify-between border-t border-separator pt-3 text-[10px] text-muted">
                <span>Weekly actions</span>
                <span className="font-semibold text-foreground">
                  {data.weeklyActivity}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-muted">
                <span>Vocabulary saved</span>
                <span className="font-semibold text-foreground">
                  {data.totals.vocabulary}
                </span>
              </div>
            </section>
          </div>

          {loading && (
            <div className="mt-4 flex items-center gap-1.5 text-[10px] text-muted">
              <Spinner size="sm" /> Refreshing
            </div>
          )}
        </>
      )}
    </>
  );
}
