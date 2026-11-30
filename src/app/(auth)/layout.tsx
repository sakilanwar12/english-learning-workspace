import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-20 items-center justify-between px-5 sm:px-8 lg:px-10">
        <BrandMark />
        <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
          >
          <ArrowLeft className="size-3.5" /> Home
        </Link>
      </header>
      <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-12 xl:px-20">
        <div className="w-full max-w-[430px]">{children}</div>
      </div>
    </div>
  );
}
