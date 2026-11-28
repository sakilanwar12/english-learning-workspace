"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Button,
  Chip,
  Input,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { InlineError } from "@/components/ui/states";
import { useCurrentUser } from "@/components/layout/user-context";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { INTEREST_OPTIONS } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import {
  changePasswordSchema,
  preferencesSchema,
  profileSchema,
} from "@/lib/validations/settings";
import type { Preferences } from "@/types/domain";

type Tab = "profile" | "preferences" | "account";

const tabs: Array<{ value: Tab; label: string; icon: React.ReactNode }> = [
  { value: "profile", label: "Profile", icon: <UserRound className="size-3.5" /> },
  { value: "preferences", label: "Preferences", icon: <Settings className="size-3.5" /> },
  { value: "account", label: "Account", icon: <ShieldCheck className="size-3.5" /> },
];

const defaultPreferences: Preferences = {
  theme: "system",
  dailyReviewGoal: 10,
  interests: [],
  defaultVocabularyView: "list",
};

export default function SettingsPage() {
  const user = useCurrentUser();
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title="Settings"
        description="Control your profile, how the workspace behaves, and the security of your account."
      />

      <div className="mb-5 flex w-fit rounded-lg border border-border bg-surface p-0.5">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors",
              tab === item.value
                ? "bg-surface-secondary text-foreground shadow-sm"
                : "text-muted hover:text-foreground",
            )}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>

      {tab === "profile" && <ProfilePanel />}
      {tab === "preferences" && <PreferencesPanel />}
      {tab === "account" && <AccountPanel />}

      <p className="mt-6 flex items-center gap-1.5 text-[10px] text-muted">
        <ShieldCheck className="size-3.5" />
        Signed in as {user.email}. Your learning data is private to your account.
      </p>
    </>
  );
}

function ProfilePanel() {
  const user = useCurrentUser();
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(user.avatar);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    const parsed = profileSchema.safeParse({ name, email, avatar });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check your details.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/v1/settings/profile", {
        method: "PUT",
        body: JSON.stringify(parsed.data),
      });
      toast.success("Profile updated");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Could not save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground">Profile details</h2>
        <p className="mt-0.5 text-[11px] text-muted">
          This information appears in your workspace greeting and account menu.
        </p>
        <div className="mt-5 max-w-lg space-y-4">
          {error && <InlineError message={error} />}
          <div className="flex items-center gap-3">
            <span className="flex size-14 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft font-display text-xl text-accent">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={`${name || "User"} avatar`}
                  className="size-full object-cover"
                />
              ) : (
                (name || "?")[0]?.toUpperCase()
              )}
            </span>
            <div className="min-w-0 flex-1">
              <TextField className="w-full">
                <Label>Avatar image URL</Label>
                <Input
                  value={avatar}
                  onChange={(event) => setAvatar(event.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
              </TextField>
            </div>
          </div>
          <TextField className="w-full">
            <Label>Full name</Label>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
            />
          </TextField>
          <TextField className="w-full">
            <Label>Email address</Label>
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </TextField>
          <div className="flex items-center gap-2 pt-1">
            <Button onPress={save} isDisabled={saving}>
              {saving ? <Spinner size="sm" color="current" /> : "Save profile"}
            </Button>
            <Button
              variant="tertiary"
              onPress={() => {
                setName(user.name);
                setEmail(user.email);
                setAvatar(user.avatar);
                setError("");
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Account
          </p>
          <div className="mt-3 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-muted">Role</span>
              <Chip size="sm" variant="soft" color={user.role === "admin" ? "accent" : "default"}>
                {user.role}
              </Chip>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Member since</span>
              <span className="text-foreground">
                {formatDate(user.createdAt, "MMM d, yyyy")}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Status</span>
              <span className="flex items-center gap-1 text-success">
                <span className="size-1.5 rounded-full bg-success" /> Active
              </span>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface-secondary/40 p-4">
          <p className="text-[11px] font-semibold text-foreground">Email changes</p>
          <p className="mt-1 text-[10px] leading-5 text-muted">
            Your email is your sign-in identity. Changing it takes effect
            immediately; there is no verification step in this version.
          </p>
        </div>
      </aside>
    </div>
  );
}

function PreferencesPanel() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const result = await apiFetch<Preferences | null>(
          "/api/v1/settings/preferences",
        );
        if (result) {
          setPreferences({
            theme: result.theme || "system",
            dailyReviewGoal: result.dailyReviewGoal || 10,
            interests: result.interests || [],
            defaultVocabularyView: result.defaultVocabularyView || "list",
          });
          setLoaded(true);
        }
      } catch (err) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Preferences could not be loaded.",
        );
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  // Align the active theme with the saved preference once it is known.
  useEffect(() => {
    if (loaded && theme && theme !== preferences.theme) {
      setTheme(preferences.theme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  async function save() {
    const parsed = preferencesSchema.safeParse(preferences);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check your preferences.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/v1/settings/preferences", {
        method: "PUT",
        body: JSON.stringify(parsed.data),
      });
      setTheme(parsed.data.theme);
      toast.success("Preferences saved");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not save preferences.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <section className="surface-card max-w-3xl rounded-2xl p-5">
      <h2 className="text-sm font-semibold text-foreground">Learning preferences</h2>
      <p className="mt-0.5 text-[11px] text-muted">
        Tune the workspace to match how you like to study.
      </p>
      <div className="mt-5 space-y-5">
        {error && <InlineError message={error} />}
        <div>
          <p className="text-[11px] font-semibold text-foreground">Theme</p>
          <p className="mt-0.5 text-[10px] text-muted">
            Applies across the entire workspace.
          </p>
          <div className="mt-2 grid max-w-md grid-cols-3 gap-2">
            {[
              { value: "light", label: "Light", icon: <Sun className="size-4" /> },
              { value: "dark", label: "Dark", icon: <Moon className="size-4" /> },
              { value: "system", label: "System", icon: <Monitor className="size-4" /> },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  setPreferences((current) => ({
                    ...current,
                    theme: option.value as Preferences["theme"],
                  }))
                }
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-[10px] font-medium transition-colors",
                  preferences.theme === option.value
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:border-accent/30",
                )}
              >
                {option.icon} {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-md">
          <TextField className="w-full">
            <Label>Daily review goal</Label>
            <Input
              type="number"
              min={1}
              max={200}
              value={String(preferences.dailyReviewGoal)}
              onChange={(event) =>
                setPreferences((current) => ({
                  ...current,
                  dailyReviewGoal: Math.max(
                    1,
                    Math.min(200, Number(event.target.value) || 1),
                  ),
                }))
              }
            />
          </TextField>
          <p className="mt-1 text-[10px] text-muted">
            Between 1 and 200 words per day. Used on your dashboard and progress
            page.
          </p>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-foreground">
            Preferred learning interests
          </p>
          <p className="mt-0.5 text-[10px] text-muted">
            Used to personalize <span className="text-accent">suggested content</span>{" "}
            on your dashboard.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.map((interest) => {
              const selected = preferences.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() =>
                    setPreferences((current) => ({
                      ...current,
                      interests: selected
                        ? current.interests.filter((item) => item !== interest)
                        : [...current.interests, interest],
                    }))
                  }
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] transition-colors",
                    selected
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted hover:border-accent/30",
                  )}
                >
                  {selected && <Check className="size-3" />} {interest}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-md">
          <SelectField
            label="Default vocabulary view"
            value={preferences.defaultVocabularyView}
            onChange={(value) =>
              setPreferences((current) => ({
                ...current,
                defaultVocabularyView: value as "list" | "spreadsheet",
              }))
            }
            options={[
              { value: "list", label: "List view" },
              { value: "spreadsheet", label: "Spreadsheet view" },
            ]}
          />
          <p className="mt-1 text-[10px] text-muted">
            You can always switch views from the vocabulary page.
          </p>
        </div>

        <Button onPress={save} isDisabled={saving}>
          {saving ? <Spinner size="sm" color="current" /> : "Save preferences"}
        </Button>
      </div>
    </section>
  );
}

function AccountPanel() {
  const user = useCurrentUser();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [saving, setSaving] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function changePassword() {
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordError(parsed.error.issues[0]?.message || "Check the form.");
      return;
    }
    setSaving(true);
    setPasswordError("");
    try {
      await apiFetch("/api/v1/settings/password", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(
        err instanceof ApiClientError
          ? err.message
          : "Could not update your password.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    setLogoutLoading(true);
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch {
      toast.danger("Could not sign out", {
        description: "Please try again.",
      });
      setLogoutLoading(false);
    }
  }

  async function deleteAccount() {
    if (confirmation !== "DELETE") {
      setDeleteError('Type "DELETE" exactly to confirm.');
      return;
    }
    if (!deletePassword) {
      setDeleteError("Enter your password.");
      return;
    }
    setDeleting(true);
    setDeleteError("");
    try {
      await apiFetch("/api/v1/settings/account", {
        method: "DELETE",
        body: JSON.stringify({ password: deletePassword, confirmation: "DELETE" }),
      });
      toast.success("Your account has been deleted");
      router.replace("/register");
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : "Could not delete your account.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <section className="surface-card rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground">Change password</h2>
        </div>
        <p className="mt-0.5 text-[11px] text-muted">
          Changing your password signs out other devices.
        </p>
        <div className="mt-4 max-w-md space-y-3">
          {passwordError && <InlineError message={passwordError} />}
          <TextField className="w-full">
            <Label>Current password</Label>
            <div className="relative">
              <Input
                type={show ? "text" : "password"}
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="pr-9"
              />
              <button
                type="button"
                aria-label={show ? "Hide passwords" : "Show passwords"}
                onClick={() => setShow((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </TextField>
          <TextField className="w-full">
            <Label>New password</Label>
            <Input
              type={show ? "text" : "password"}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 8 characters"
            />
          </TextField>
          <TextField className="w-full">
            <Label>Confirm new password</Label>
            <Input
              type={show ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </TextField>
          <Button onPress={changePassword} isDisabled={saving}>
            {saving ? <Spinner size="sm" color="current" /> : "Update password"}
          </Button>
        </div>
      </section>

      <section className="surface-card rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground">Session</h2>
        <p className="mt-0.5 text-[11px] text-muted">
          Sign out of this browser. Your learning data stays safe.
        </p>
        <Button
          className="mt-4"
          variant="outline"
          onPress={logout}
          isDisabled={logoutLoading}
        >
          {logoutLoading ? (
            <Spinner size="sm" />
          ) : (
            <>
              <LogOut className="size-4" /> Log out
            </>
          )}
        </Button>
      </section>

      <section className="rounded-2xl border border-danger/20 bg-danger-soft/30 p-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-danger" />
          <h2 className="text-sm font-semibold text-danger">Danger zone</h2>
        </div>
        <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted">
          Deleting your account permanently removes your vocabulary, grammar
          notes, collections, review history, saved content and preferences.
          This cannot be undone.
        </p>
        {user.role === "admin" ? (
          <p className="mt-3 rounded-lg border border-border bg-surface px-3 py-2 text-[10px] text-muted">
            Admin accounts cannot self-delete. Ask another administrator to
            transfer or remove this account.
          </p>
        ) : (
          <Button
            className="mt-4"
            variant="danger-soft"
            onPress={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" /> Delete my account
          </Button>
        )}
      </section>

      <ModalShell
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) {
            setDeletePassword("");
            setConfirmation("");
            setDeleteError("");
          }
        }}
        title="Delete your account permanently?"
        description="All of your personal learning data will be removed. This action cannot be reversed."
        footer={
          <>
            <Button variant="tertiary" onPress={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onPress={deleteAccount}
              isDisabled={deleting || confirmation !== "DELETE" || !deletePassword}
            >
              {deleting ? <Spinner size="sm" color="current" /> : "Delete account"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {deleteError && <InlineError message={deleteError} />}
          <TextField className="w-full">
            <Label>Your password</Label>
            <Input
              type="password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
            />
          </TextField>
          <TextField className="w-full">
            <Label>Type DELETE to confirm</Label>
            <Input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="DELETE"
            />
          </TextField>
        </div>
      </ModalShell>
    </div>
  );
}
