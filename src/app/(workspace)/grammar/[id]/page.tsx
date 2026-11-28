import { GrammarWorkspace } from "@/components/grammar/grammar-workspace";

export default async function EditGrammarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GrammarWorkspace noteId={id} />;
}
