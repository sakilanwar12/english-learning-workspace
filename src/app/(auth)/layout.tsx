import Link from "next/link";
import { ArrowLeft, Check, LockKeyhole, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_TAGLINE } from "@/lib/constants";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(520px,0.95fr)]">
      <aside className="relative hidden overflow-hidden bg-[#F1E8FA] p-10 lg:flex lg:flex-col lg:justify-between xl:p-14 dark:bg-[#22152f]">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="absolute -right-24 top-36 size-80 rounded-full border border-[#5610A5]/10" />
        <div className="absolute -right-8 top-52 size-56 rounded-full border border-[#5610A5]/10" />

        <div className="relative z-10 flex items-center justify-between">
          <BrandMark />
          <span className="rounded-full border border-[#5610A5]/15 bg-white/45 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#5610A5] dark:bg-white/5 dark:text-[#d7c4f8]">
            Private by design
          </span>
        </div>

        <div className="relative z-10 max-w-xl pb-4">
          <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#5610A5]/65 dark:text-[#d7c4f8]/65">
            Your personal English workspace
          </p>
          <h1 className="font-display text-[clamp(3.2rem,5vw,5.2rem)] leading-[0.96] text-[#2d1146] dark:text-[#f7f1ff]">
            Every word worth
            <br />
            remembering,
            <br />
            <span className="italic text-[#5610A5] dark:text-[#c3a6f8]">
              in one place.
            </span>
          </h1>
          <p className="mt-7 max-w-md text-[15px] leading-7 text-[#574a64] dark:text-[#c7bcd4]">
            {APP_TAGLINE} Collect words from books, newspapers and daily life.
            Build a grammar notebook that actually belongs to you.
          </p>

          <div className="mt-9 grid max-w-md grid-cols-3 gap-3">
            {[
              ["Save", "Words & phrases"],
              ["Shape", "Your own library"],
              ["Recall", "With smart review"],
            ].map(([title, subtitle]) => (
              <div
                key={title}
                className="rounded-xl border border-white/60 bg-white/45 p-3.5 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.04]"
              >
                <p className="text-sm font-semibold text-[#2d1146] dark:text-[#f7f1ff]">
                  {title}
                </p>
                <p className="mt-1 text-[11px] leading-4 text-[#6a5b78] dark:text-[#b7aac6]">
                  {subtitle}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-medium text-[#6a5b78] dark:text-[#b7aac6]">
          <span className="flex items-center gap-1.5">
            <LockKeyhole className="size-3.5" /> Your notes stay yours
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="size-3.5" /> No verification hoops
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3.5" /> Built for daily use
          </span>
        </div>
      </aside>

      <main className="flex min-h-dvh flex-col">
        <header className="flex h-20 items-center justify-between px-5 sm:px-8 lg:px-10">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <Link
            href="/"
            className="hidden items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground lg:flex"
          >
            <ArrowLeft className="size-3.5" /> Home
          </Link>
          <ThemeToggle />
        </header>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-12 xl:px-20">
          <div className="w-full max-w-[430px]">{children}</div>
        </div>
        <footer className="px-5 py-5 text-center text-[11px] text-muted sm:px-8">
          © Lingua · Built for focused learning
        </footer>
      </main>
    </div>
  );
}
