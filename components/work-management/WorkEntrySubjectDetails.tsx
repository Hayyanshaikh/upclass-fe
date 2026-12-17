import { LuPaperclip } from "react-icons/lu";
import type { WorkEntrySubjectDto } from "@/app/api/schemas";
import { formatWorkSubjectName } from "@/lib/api/work-management";

type WorkEntrySubjectDetailsProps = {
  subject: WorkEntrySubjectDto;
};

export default function WorkEntrySubjectDetails({
  subject,
}: WorkEntrySubjectDetailsProps) {
  const attachments = subject.attachments ?? [];
  const meta = [
    subject.chapter
      ? { label: "Chapter / Unit", value: subject.chapter }
      : null,
    subject.bookPage ? { label: "Book page", value: subject.bookPage } : null,
    subject.exercise ? { label: "Exercise", value: subject.exercise } : null,
  ].filter((item): item is { label: string; value: string } =>
    Boolean(item),
  );

  return (
    <section className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-dark">
            {formatWorkSubjectName(subject.subjectName, subject.subjectCode)}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-dark">
            {subject.title?.trim() || "Untitled"}
          </p>
        </div>
        {attachments.length > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-gray">
            <LuPaperclip size={13} aria-hidden="true" />
            {attachments.length}
          </span>
        )}
      </div>

      {meta.length > 0 && (
        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {meta.map((item) => (
            <div key={item.label} className="flex gap-1">
              <dt className="text-gray">{item.label}:</dt>
              <dd className="font-semibold text-dark">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-gray">
        {subject.description?.trim() || "No description."}
      </p>

      {attachments.length > 0 && (
        <ul role="list" className="mt-3 flex flex-col gap-2">
          {attachments.map((attachment) => (
            <li key={attachment.id}>
              <a
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/5 hover:underline"
              >
                <LuPaperclip size={15} aria-hidden="true" />
                <span className="min-w-0 truncate">{attachment.name}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
