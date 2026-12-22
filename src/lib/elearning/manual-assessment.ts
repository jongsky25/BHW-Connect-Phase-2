// A shared bank is not a learner release decision. The manual currently
// offers Chapter 3 lessons and guided practice without a learner exam.
export function isLessonOnlyChapter(programKey: string, chapterKey: string) {
  return programKey === "bhw-reference-manual" && chapterKey === "chapter-3";
}
