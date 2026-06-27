export type ContentType = "post" | "video" | "story" | "live";
export type Item = { id: string; text: string; note: string; type: ContentType };
export type Plan = {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  includeWeekends: boolean;
  logo?: string | null;
  items: Record<string, Item[]>;
  updatedAt: number;
};
export type Library = { plans: Record<string, Plan> };

export const TYPES: {
  id: ContentType; label: string; dot: string; ring: string; text: string; hover: string; solid: string;
}[] = [
  { id: "post",  label: "Post",  dot: "bg-blue-500",    ring: "border-blue-400",    text: "text-blue-600",    hover: "hover:bg-blue-50",    solid: "bg-blue-500" },
  { id: "video", label: "Video", dot: "bg-red-500",     ring: "border-red-400",     text: "text-red-600",     hover: "hover:bg-red-50",     solid: "bg-red-500" },
  { id: "story", label: "Story", dot: "bg-amber-500",   ring: "border-amber-400",   text: "text-amber-600",   hover: "hover:bg-amber-50",   solid: "bg-amber-500" },
  { id: "live",  label: "Live",  dot: "bg-emerald-500", ring: "border-emerald-400", text: "text-emerald-600", hover: "hover:bg-emerald-50", solid: "bg-emerald-500" },
];