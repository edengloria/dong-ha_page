import type { RecordLabel } from "@/lib/record-labels"

export function RecordName({ label }: { label: RecordLabel }) {
  if (!label.english) return <>{label.original}</>
  return <>
    <span lang="ko">{label.original}</span>
    <span className="record-english" lang={label.romanized ? "ko-Latn" : "en"}>{label.english}</span>
  </>
}
