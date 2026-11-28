"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Input,
  Label,
  Spinner,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { InlineError } from "@/components/ui/states";
import { CollectionIcon } from "@/components/collections/collection-icon";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { COLLECTION_ICONS, COLLECTION_TYPES } from "@/lib/constants";
import { collectionInputSchema } from "@/lib/validations/collections";
import { cn } from "@/lib/utils";
import type { CollectionSummary } from "@/types/domain";

export function CollectionForm({
  open,
  onOpenChange,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: CollectionSummary | null;
  onSaved?: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("BookOpen");
  const [collectionType, setCollectionType] = useState<
    "vocabulary" | "grammar" | "mixed"
  >("vocabulary");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || "");
    setDescription(initial?.description || "");
    setIcon(initial?.icon || "BookOpen");
    setCollectionType(initial?.collectionType || "vocabulary");
    setError("");
  }, [open, initial]);

  async function save() {
    const parsed = collectionInputSchema.safeParse({
      name,
      description,
      icon,
      collectionType,
      visibility: "private",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check the form and try again.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (initial) {
        await apiFetch(`/api/v1/collections/${initial._id}`, {
          method: "PUT",
          body: JSON.stringify(parsed.data),
        });
        toast.success("Collection updated");
      } else {
        await apiFetch("/api/v1/collections", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        toast.success("Collection created");
      }
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Unable to save collection.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? "Edit collection" : "Create a collection"}
      description="Collections are private by default. An item can belong to more than one."
      size="md"
      footer={
        <>
          <Button variant="tertiary" onPress={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onPress={save} isDisabled={saving}>
            {saving ? (
              <Spinner size="sm" color="current" />
            ) : initial ? (
              "Save changes"
            ) : (
              "Create collection"
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <InlineError message={error} />}
        <TextField className="w-full" isInvalid={!!error && !name.trim()}>
          <Label>Name</Label>
          <Input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Newspaper vocabulary"
            maxLength={100}
          />
        </TextField>
        <TextField className="w-full">
          <Label>Description</Label>
          <TextArea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What belongs in this collection?"
            rows={2}
            maxLength={800}
          />
        </TextField>
        <SelectField
          label="Collection type"
          value={collectionType}
          onChange={(value) =>
            setCollectionType(value as "vocabulary" | "grammar" | "mixed")
          }
          options={COLLECTION_TYPES.map((type) => ({
            value: type.value,
            label: type.label,
          }))}
        />
        <div>
          <p className="mb-2 text-[11px] font-semibold text-foreground">
            Collection icon
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COLLECTION_ICONS.map((iconName) => (
              <button
                key={iconName}
                type="button"
                aria-label={`Choose ${iconName} icon`}
                onClick={() => setIcon(iconName)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg border transition-colors",
                  icon === iconName
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface text-muted hover:border-accent/30",
                )}
              >
                <CollectionIcon name={iconName} className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
