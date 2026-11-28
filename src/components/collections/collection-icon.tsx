import {
  Bookmark,
  BookOpen,
  Brain,
  Briefcase,
  Flame,
  Globe2,
  GraduationCap,
  Layers,
  Newspaper,
  Sparkles,
} from "lucide-react";

const icons = {
  BookOpen,
  GraduationCap,
  Newspaper,
  Flame,
  Briefcase,
  Globe2,
  Sparkles,
  Layers,
  Bookmark,
  Brain,
};

export function CollectionIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name as keyof typeof icons] || BookOpen;
  return <Icon className={className} />;
}
