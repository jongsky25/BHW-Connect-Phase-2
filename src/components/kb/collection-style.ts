import type { CollectionId } from "@/lib/kb/collections";

// One colour per Knowledge Base collection, shared by the KB home and the
// topic page. Text always sits on the surface or uses ink on a light tint:
// coloured text on its own tint falls short of 4.5:1 in some colourways.
export const COLLECTION_STYLE: Record<CollectionId, { bar: string; badge: string; chip: string; open: string }> = {
  manual: { bar: "bg-primary", badge: "bg-primary/15 text-ink", chip: "border-primary/40 text-primary-text", open: "open:border-primary" },
  hhp: { bar: "bg-secondary", badge: "bg-secondary/15 text-ink", chip: "border-secondary/40 text-secondary", open: "open:border-secondary" },
  philhealth: { bar: "bg-info", badge: "bg-info/15 text-ink", chip: "border-info/40 text-info", open: "open:border-info" },
  other: { bar: "bg-celebration", badge: "bg-celebration/25 text-ink", chip: "border-ink/25 text-ink", open: "open:border-ink/40" },
};
