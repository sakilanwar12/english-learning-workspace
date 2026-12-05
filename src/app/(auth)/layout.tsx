import { AuthWordJar } from "@/components/auth-word-jar";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[1.08fr_1fr]">
      <aside className="relative hidden min-h-dvh overflow-hidden bg-[#241135] lg:block">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="hero-grid-lines absolute inset-0 opacity-[0.07]" />
          <div className="absolute -left-24 -top-24 size-[28rem] rounded-full bg-accent/25 blur-[120px]" />
          <div className="absolute bottom-0 left-1/2 h-96 w-[36rem] -translate-x-1/2 rounded-full bg-accent/30 blur-[120px]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#190a29] to-transparent" />
        </div>

        <div className="relative flex h-full flex-col p-10 xl:p-14">
          <div>
            <h2 className="max-w-sm text-balance font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-white">
              Every word adds up.
            </h2>
            <p className="mt-3 max-w-[26rem] text-sm leading-relaxed text-white/55">
Every small step brings you closer to your goal. Learn, grow, and achieve—one step at a time.            </p>
          </div>

          <div className="relative flex flex-1 items-end justify-center pb-2">
            <AuthWordJar />
          </div>
        </div>
      </aside>
      <main className="flex min-h-dvh flex-col">
        <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
          <div className="w-full max-w-[380px]">
            <BrandMark className="mb-10" />
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
