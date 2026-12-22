// Feedback stores the pathname only. Preserve the reviewed unit in a
// versioned anchor without recording the browser's query string.
export const reviewPath = "/admin/courses/chapter-3-review";
type Language = "en" | "fil";

export function reviewHref(unit: number, lang: Language, compare: boolean) {
  return `${reviewPath}?unit=${unit}&lang=${lang}${compare ? "&compare=1" : ""}`;
}

export function reviewAnchor(version: string, unit: number, lang: Language, compare: boolean, item: string) {
  return `${version}-u${unit}-${lang}-${compare ? "both" : "one"}-${item}`;
}

// Selectors are untrusted feedback data. Only reconstruct this known route
// from controlled fields. Old, unknown and malformed references stay plain.
export function feedbackHref(path: string, selector: string | null) {
  if (path !== reviewPath || !selector) return path;
  const match = /^#c3-review-1-u([1-9]|1[0-2])-(en|fil)-(both|one)-(?:scoring|(?:question|case|lesson)-3-\1-(?:[1-9]|1[0-2]))$/.exec(selector);
  if (!match) return path;
  return reviewHref(Number(match[1]), match[2] === "fil" ? "fil" : "en", match[3] === "both") + selector;
}
