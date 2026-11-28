"use client";

import Link from "next/link";
import {
  Button,
  Chip,
} from "@heroui/react";
import {
  BookOpen,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useCurrentUser } from "@/components/layout/user-context";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default function AdminSettingsPage() {
  const user = useCurrentUser();

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Admin settings"
        description="Platform-wide configuration is controlled through environment variables and deployment settings."
        actions={
          <Link href="/settings">
            <Button variant="outline">
              <Settings className="size-4" /> My account settings
            </Button>
          </Link>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="surface-card rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent" />
              <h2 className="text-sm font-semibold text-foreground">
                Platform configuration
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-muted">
              Read-only summary of how this deployment is configured.
            </p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <ConfigRow
                icon={<BookOpen className="size-3.5" />}
                label="Application"
                value={APP_NAME}
                hint={APP_TAGLINE}
              />
              <ConfigRow
                icon={<Database className="size-3.5" />}
                label="Database"
                value="MongoDB via Mongoose"
                hint="Connection supplied by MONGODB_URI"
              />
              <ConfigRow
                icon={<KeyRound className="size-3.5" />}
                label="Authentication"
                value="Signed HTTP-only session"
                hint="bcrypt password hashing · SameSite=Lax"
              />
              <ConfigRow
                icon={<Mail className="size-3.5" />}
                label="Password reset"
                value="Architecture ready"
                hint="Requires an email provider in production"
              />
              <ConfigRow
                icon={<Lock className="size-3.5" />}
                label="Private data"
                value="Per-user ownership"
                hint="Every personal query filters by session user"
              />
              <ConfigRow
                icon={<ShieldCheck className="size-3.5" />}
                label="Admin access"
                value="Server-side role checks"
                hint="Client role claims are never trusted"
              />
            </dl>
          </section>

          <section className="surface-card rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Content operations
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Shortcuts to the taxonomy and publishing tools.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <OperationLink
                href="/admin/vocabulary"
                title="Vocabulary sets"
                description="Create, edit and publish curated word sets."
              />
              <OperationLink
                href="/admin/grammar"
                title="Grammar guides"
                description="Write and publish rich grammar references."
              />
              <OperationLink
                href="/admin/categories"
                title="Categories"
                description="Rename a category across all content."
              />
              <OperationLink
                href="/admin/tags"
                title="Tags"
                description="Keep search topics consistent."
              />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface-secondary/40 p-4">
            <h2 className="text-xs font-semibold text-foreground">
              Deployment checklist
            </h2>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-5 text-muted">
              <li>
                • Set <code className="rounded bg-surface px-1">MONGODB_URI</code>{" "}
                and a 24+ character{" "}
                <code className="rounded bg-surface px-1">AUTH_SECRET</code>.
              </li>
              <li>
                • Serve over HTTPS so session cookies are marked{" "}
                <code className="rounded bg-surface px-1">Secure</code> in
                production.
              </li>
              <li>
                • Configure an email provider before relying on password reset in
                production.
              </li>
              <li>
                • Create at least two administrator accounts so access survives
                staff changes.
              </li>
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="surface-card rounded-2xl p-5">
            <span className="flex size-11 items-center justify-center overflow-hidden rounded-xl bg-accent-soft font-display text-lg text-accent">
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar} alt="" className="size-full object-cover" />
              ) : (
                user.name[0]?.toUpperCase()
              )}
            </span>
            <h2 className="mt-3 text-sm font-semibold text-foreground">
              {user.name}
            </h2>
            <p className="text-[11px] text-muted">{user.email}</p>
            <div className="mt-2 flex items-center gap-1.5">
              <Chip size="sm" variant="soft" color="accent">
                <ShieldCheck className="size-3" /> Administrator
              </Chip>
              <Chip size="sm" variant="soft" color="success">
                Active
              </Chip>
            </div>
            <div className="mt-3 space-y-1.5 border-t border-separator pt-3 text-[10px]">
              <div className="flex justify-between">
                <span className="text-muted">Member since</span>
                <span className="text-foreground">
                  {formatDate(user.createdAt, "MMM d, yyyy")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Role</span>
                <span className="text-foreground">{user.role}</span>
              </div>
            </div>
            <Link href="/settings" className="mt-4 block">
              <Button fullWidth variant="outline">
                <UserRound className="size-4" /> Edit my profile
              </Button>
            </Link>
          </section>

          <div className="rounded-xl border border-accent/15 bg-accent-soft/40 p-4">
            <p className="text-[11px] font-semibold text-foreground">
              A note on safety
            </p>
            <p className="mt-1 text-[10px] leading-5 text-muted">
              Never share the contents of environment files. Database credentials
              and the session secret are intentionally not shown in this admin
              console.
            </p>
            <Link
              href="/admin/reports"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-accent hover:underline"
            >
              Open platform reports <ExternalLink className="size-3" />
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}

function ConfigRow({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-border px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-muted">
        {icon} {label}
      </dt>
      <dd className="mt-1 text-[11px] font-semibold text-foreground">{value}</dd>
      <dd className="mt-0.5 text-[9px] leading-4 text-muted">{hint}</dd>
    </div>
  );
}

function OperationLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-border px-3 py-2.5 transition-colors hover:border-accent/30 hover:bg-accent-soft/20"
    >
      <p className="text-[11px] font-semibold text-foreground">{title}</p>
      <p className="mt-0.5 text-[9px] leading-4 text-muted">{description}</p>
    </Link>
  );
}
