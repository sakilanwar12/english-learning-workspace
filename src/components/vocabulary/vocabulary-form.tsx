"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FieldError,
  Input,
  Label,
  Spinner,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import { ChevronDown, Info, Plus, Sparkles } from "lucide-react";
import { z } from "zod";
import { ModalShell } from "@/components/ui/modal-shell";
import { SelectField } from "@/components/ui/select-field";
import { apiFetch, ApiClientError } from "@/lib/client-api";
import { PARTS_OF_SPEECH } from "@/lib/constants";
import { splitCommaValues, splitLines } from "@/lib/utils";
import type { CollectionSummary, VocabularyWord } from "@/types/domain";

const formSchema = z.object({
  word: z.string().trim().min(1, "A word is required").max(120),
  meaning: z.string().max(2000),
  pronunciation: z.string().max(250),
  partOfSpeech: z.string().max(80),
  synonyms: z.string().max(1000),
  antonyms: z.string().max(1000),
  examples: z.string().max(4000),
  personalNote: z.string().max(4000),
  tags: z.string().max(1000),
  collectionId: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

type Suggestion = { _id: string; word: string; meaning: string };

export function VocabularyForm({
  open,
  onOpenChange,
  wordId,
  defaultCollectionId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wordId?: string | null;
  defaultCollectionId?: string;
  onSaved?: () => void;
}) {
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [serverError, setServerError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      word: "",
      meaning: "",
      pronunciation: "",
      partOfSpeech: "",
      synonyms: "",
      antonyms: "",
      examples: "",
      personalNote: "",
      tags: "",
      collectionId: defaultCollectionId || "",
    },
  });

  const watchedWord = useWatch({ control, name: "word" }) ?? "";
  const collectionId = useWatch({ control, name: "collectionId" }) ?? "";
  const partOfSpeech = useWatch({ control, name: "partOfSpeech" }) ?? "";

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setServerError("");
    setSuggestions([]);

    const collectionsPromise = apiFetch<CollectionSummary[]>("/api/v1/collections");
    const wordPromise = wordId
      ? apiFetch<VocabularyWord>(`/api/v1/vocabulary/${wordId}`)
      : Promise.resolve(null);

    Promise.all([collectionsPromise, wordPromise])
      .then(([collectionList, word]) => {
        if (cancelled) return;
        setCollections(
          collectionList.filter(
            (collection) => collection.collectionType !== "grammar",
          ),
        );
        if (word) {
          reset({
            word: word.word,
            meaning: word.meaning || "",
            pronunciation: word.pronunciation || "",
            partOfSpeech: word.partOfSpeech || "",
            synonyms: word.synonyms.join(", "),
            antonyms: word.antonyms.join(", "),
            examples: word.examples.join("\n"),
            personalNote: word.personalNote || "",
            tags: word.tags.join(", "),
            collectionId: word.collectionIds?.[0] || "",
          });
          setShowMore(
            Boolean(
              word.synonyms.length ||
                word.antonyms.length ||
                word.examples.length ||
                word.personalNote ||
                word.tags.length,
            ),
          );
        } else {
          reset({
            word: "",
            meaning: "",
            pronunciation: "",
            partOfSpeech: "",
            synonyms: "",
            antonyms: "",
            examples: "",
            personalNote: "",
            tags: "",
            collectionId: defaultCollectionId || "",
          });
          setShowMore(false);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setServerError(
            error instanceof ApiClientError
              ? error.message
              : "Unable to load the word form.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, wordId, defaultCollectionId, reset]);

  useEffect(() => {
    if (!open || wordId || !watchedWord || watchedWord.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<Suggestion[]>(
        `/api/v1/vocabulary/suggest?word=${encodeURIComponent(watchedWord.trim())}`,
      )
        .then((items) => setSuggestions(items))
        .catch(() => setSuggestions([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [watchedWord, open, wordId]);

  async function onSubmit(values: FormValues) {
    setServerError("");
    try {
      const payload = {
        word: values.word,
        meaning: values.meaning,
        pronunciation: values.pronunciation,
        partOfSpeech: values.partOfSpeech,
        synonyms: splitCommaValues(values.synonyms),
        antonyms: splitCommaValues(values.antonyms),
        examples: splitLines(values.examples),
        personalNote: values.personalNote,
        tags: splitCommaValues(values.tags),
        collectionIds: values.collectionId ? [values.collectionId] : [],
      };

      if (wordId) {
        await apiFetch(`/api/v1/vocabulary/${wordId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Word updated", {
          description: "Your changes are saved.",
        });
      } else {
        await apiFetch("/api/v1/vocabulary", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Word saved", {
          description: `“${values.word}” was added to your library.`,
        });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Unable to save this word right now.",
      );
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title={wordId ? "Edit word" : "Add a new word"}
      description={
        wordId
          ? "Update the details of this vocabulary entry."
          : "Only the word is required. Add as much or as little as you need."
      }
      size="lg"
      footer={
        <>
          <Button
            variant="tertiary"
            onPress={() => onOpenChange(false)}
            isDisabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onPress={() => formRef.current?.requestSubmit()}
            isDisabled={isSubmitting || loading}
          >
            {isSubmitting ? (
              <Spinner size="sm" color="current" />
            ) : wordId ? (
              "Save changes"
            ) : (
              <>
                <Plus className="size-4" /> Save word
              </>
            )}
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {serverError && (
            <div className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              {serverError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="word"
              isInvalid={!!errors.word}
              validationBehavior="aria"
              className="w-full"
            >
              <Label>Word</Label>
              <Input
                placeholder="e.g. serendipity"
                autoFocus
                autoComplete="off"
                {...register("word")}
              />
              {errors.word && <FieldError>{errors.word.message}</FieldError>}
            </TextField>

            <TextField name="pronunciation" className="w-full">
              <Label>Pronunciation</Label>
              <Input
                placeholder="/ˌser.ənˈdɪp.ə.ti/"
                autoComplete="off"
                {...register("pronunciation")}
              />
            </TextField>
          </div>

          <TextField name="meaning" className="w-full">
            <Label>Meaning</Label>
            <TextArea
              placeholder="What does this word mean?"
              rows={2}
              {...register("meaning")}
            />
          </TextField>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="partOfSpeech"
              render={() => (
                <SelectField
                  label="Part of speech"
                  value={partOfSpeech || null}
                  onChange={(value) => setValue("partOfSpeech", value)}
                  placeholder="Choose a type"
                  options={PARTS_OF_SPEECH.map((value) => ({
                    value,
                    label: value,
                  }))}
                />
              )}
            />

            <SelectField
              label="Collection"
              value={collectionId || null}
              onChange={(value) => setValue("collectionId", value)}
              placeholder="No collection"
              options={collections.map((collection) => ({
                value: collection._id,
                label: collection.name,
              }))}
            />
          </div>

          {suggestions.length > 0 && (
            <div className="rounded-xl border border-warning/20 bg-warning-soft px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-warning-soft-foreground">
                <Info className="size-3.5" /> You already have a similar word
              </p>
              <div className="mt-1.5 space-y-1">
                {suggestions.map((suggestion) => (
                  <p
                    key={suggestion._id}
                    className="text-[11px] leading-5 text-muted"
                  >
                    <span className="font-semibold text-foreground">
                      {suggestion.word}
                    </span>
                    {suggestion.meaning ? ` — ${suggestion.meaning}` : ""}
                  </p>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] text-muted">
                You can still save this entry for a different meaning or context.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowMore((value) => !value)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-accent"
          >
            <ChevronDown
              className={`size-3.5 transition-transform ${showMore ? "rotate-180" : ""}`}
            />
            {showMore ? "Hide extra details" : "Add extra details"}
            <span className="font-normal text-muted">
              synonyms, examples, notes, tags
            </span>
          </button>

          {showMore && (
            <div className="space-y-4 border-t border-border pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="synonyms" className="w-full">
                  <Label>Synonyms</Label>
                  <Input
                    placeholder="Separate with commas"
                    {...register("synonyms")}
                  />
                </TextField>
                <TextField name="antonyms" className="w-full">
                  <Label>Antonyms</Label>
                  <Input
                    placeholder="Separate with commas"
                    {...register("antonyms")}
                  />
                </TextField>
              </div>

              <TextField name="examples" className="w-full">
                <Label>Example sentences</Label>
                <TextArea
                  placeholder={"One sentence per line\nShe found the answer by serendipity."}
                  rows={3}
                  {...register("examples")}
                />
              </TextField>

              <TextField name="personalNote" className="w-full">
                <Label>Personal note</Label>
                <TextArea
                  placeholder="Your own memory hook, context, or observation"
                  rows={2}
                  {...register("personalNote")}
                />
              </TextField>

              <TextField name="tags" className="w-full">
                <Label>Tags</Label>
                <Input
                  placeholder="newspaper, ielts, difficult"
                  {...register("tags")}
                />
              </TextField>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-accent-soft/60 px-3.5 py-2.5">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" />
            <p className="text-[11px] leading-5 text-muted">
              Every new word is added to your review queue automatically. You
              can adjust the schedule by reviewing it.
            </p>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
