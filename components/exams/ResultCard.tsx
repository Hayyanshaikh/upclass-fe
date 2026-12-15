"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LuAward, LuGraduationCap } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import StatusBadge from "@/components/ui/StatusBadge";
import { resultCardSignatures } from "@/constants/result-card";
import {
  useExamsControllerResultCard,
  useExamsControllerResultCards,
} from "@/app/api/endpoints";
import type { ResultCardData } from "@/types/result-card";

function ResultCardSheet({
  card,
  failedLogo,
  onLogoError,
}: {
  card: ResultCardData;
  failedLogo: string | null;
  onLogoError: (logo: string) => void;
}) {
  const infoCells = [
    {
      label: "Student",
      value: card.student.name,
      className: "col-span-2 border-r border-b",
      mono: false,
    },
    {
      label: "Class",
      value: card.student.classLabel,
      className: "border-r border-b",
      mono: true,
    },
    {
      label: "Roll No",
      value: card.student.roll,
      className: "border-b",
      mono: true,
    },
    {
      label: "Guardian",
      value: card.student.guardian,
      className: "col-span-2 border-r",
      mono: false,
    },
    {
      label: "Academic Year",
      value: card.exam.academicYear ?? "—",
      className: "border-r",
      mono: true,
    },
    {
      label: "Rank",
      value:
        card.totals.rank !== null
          ? `${card.totals.rank} of ${card.totals.totalStudents}`
          : "—",
      className: "",
      mono: true,
    },
  ];

  return (
    <>
      <header className="flex items-start justify-between gap-4 border-b-[3px] border-primary pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f0a03a] text-white">
            {card.school.logo && failedLogo !== card.school.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.school.logo}
                alt={`${card.school.name} logo`}
                className="size-full object-cover"
                onError={() => onLogoError(card.school.logo ?? "")}
              />
            ) : (
              <LuGraduationCap size={28} aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="text-xl leading-tight font-extrabold tracking-tight uppercase">
              {card.school.name}
            </h2>
            <p className="mt-1 text-xs text-gray">
              {[card.school.address, card.school.phone]
                .filter(Boolean)
                .join(" · ") || "—"}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1 text-[10px] font-bold tracking-[0.22em] text-white">
            <LuAward size={13} aria-hidden="true" />
            RESULT CARD
          </span>
          <p className="mt-2 text-sm font-bold">{card.exam.name}</p>
          <p className="text-xs text-gray">
            {[card.exam.type, card.exam.term, card.exam.academicYear]
              .filter(Boolean)
              .join(" · ") || "—"}
          </p>
        </div>
      </header>

      <section className="mt-5 grid grid-cols-4 overflow-hidden rounded-md border border-border text-sm">
        {infoCells.map((cell) => (
          <div
            key={cell.label}
            className={`border-border px-4 py-2.5 ${cell.className}`}
          >
            <p className="text-[10px] font-bold tracking-wider text-gray uppercase">
              {cell.label}
            </p>
            <p
              className={`mt-0.5 font-semibold ${cell.mono ? "font-mono" : ""}`}
            >
              {cell.value || "—"}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-5 overflow-hidden rounded-md border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-primary text-white">
              <th className="w-10 px-3 py-2.5 text-center text-[10px] font-bold tracking-wider uppercase">
                #
              </th>
              <th className="px-3 py-2.5 text-left text-[10px] font-bold tracking-[0.15em] uppercase">
                Subject
              </th>
              <th className="px-3 py-2.5 text-center text-[10px] font-bold tracking-[0.15em] uppercase">
                Total
              </th>
              <th className="px-3 py-2.5 text-center text-[10px] font-bold tracking-[0.15em] uppercase">
                Passing
              </th>
              <th className="px-4 py-2.5 text-center text-[10px] font-bold tracking-[0.15em] uppercase">
                Obtained
              </th>
              <th className="px-3 py-2.5 text-center text-[10px] font-bold tracking-[0.15em] uppercase">
                Grade
              </th>
            </tr>
          </thead>
          <tbody>
            {card.subjects.map((subject, index) => (
              <tr
                key={`${subject.subject}-${index}`}
                className="border-t border-border"
              >
                <td className="px-3 py-2.5 text-center text-xs text-gray">
                  {index + 1}
                </td>
                <td className="px-3 py-2.5 font-medium">{subject.subject}</td>
                <td className="px-3 py-2.5 text-center font-mono">
                  {subject.total}
                </td>
                <td className="px-3 py-2.5 text-center font-mono">
                  {subject.passing}
                </td>
                <td className="px-4 py-2.5 text-center font-mono font-semibold">
                  {subject.absent ? (
                    <span className="text-danger">Absent</span>
                  ) : (
                    subject.obtained
                  )}
                </td>
                <td className="px-3 py-2.5 text-center">
                  <StatusBadge
                    variant={subject.grade === "F" ? "danger" : "success"}
                  >
                    {subject.grade}
                  </StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-primary/30 bg-foreground font-bold">
              <td className="px-3 py-2.5" />
              <td className="px-3 py-2.5">Total</td>
              <td className="px-3 py-2.5 text-center font-mono">
                {card.totals.total}
              </td>
              <td className="px-3 py-2.5" />
              <td className="px-4 py-2.5 text-center font-mono">
                {card.totals.obtained}
              </td>
              <td className="px-3 py-2.5" />
            </tr>
          </tfoot>
        </table>
      </section>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-md border border-border px-4 py-3">
          <dt className="text-[10px] font-bold tracking-wider text-gray uppercase">
            Percentage
          </dt>
          <dd className="mt-0.5 font-mono text-xl font-extrabold text-dark">
            {card.totals.percentage.toFixed(1)}%
          </dd>
        </div>
        <div className="rounded-md border border-border px-4 py-3">
          <dt className="text-[10px] font-bold tracking-wider text-gray uppercase">
            Grade
          </dt>
          <dd
            className={`mt-0.5 text-xl font-extrabold ${
              card.totals.grade === "F" ? "text-danger" : "text-dark"
            }`}
          >
            {card.totals.grade}
          </dd>
        </div>
        <div className="rounded-md border border-border px-4 py-3">
          <dt className="text-[10px] font-bold tracking-wider text-gray uppercase">
            Result
          </dt>
          <dd
            className={`mt-0.5 text-xl font-extrabold ${
              card.totals.result === "Pass" ? "text-success" : "text-danger"
            }`}
          >
            {card.totals.result}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <p className="text-[10px] font-bold tracking-wider text-gray uppercase">
          Class teacher remarks
        </p>
        <p className="mt-1 text-sm font-semibold text-dark">
          {card.remarks ?? "—"}
        </p>
      </div>

      <div className="mt-auto pt-8">
        <div className="grid grid-cols-3 gap-8">
          {resultCardSignatures.map((label) => (
            <div
              key={label}
              className="border-t border-gray pt-2 text-center text-xs text-gray"
            >
              {label}
            </div>
          ))}
        </div>

        <footer className="mt-6 border-t border-dashed border-gray/40 pt-3">
          <div className="flex items-center justify-center gap-2">
            <span className="flex size-5 items-center justify-center rounded-sm bg-secondary text-dark">
              <LuGraduationCap size={12} aria-hidden="true" />
            </span>
            <span className="text-[10px] font-bold tracking-[0.2em] text-gray">
              POWERED BY UPCLASS
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}

export default function ResultCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examId = searchParams.get("exam") ?? "";
  const studentId = searchParams.get("student") ?? "";
  const classSectionId = searchParams.get("classSection") ?? undefined;
  const autoPrint = searchParams.get("print") === "1";
  const isSingle = Boolean(studentId);

  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const printedRef = useRef(false);

  const singleQuery = useExamsControllerResultCard(
    examId,
    { studentId },
    {
      query: {
        enabled: Boolean(examId && studentId),
        refetchOnMount: "always",
      },
    },
  );
  const cardsQuery = useExamsControllerResultCards(examId, { classSectionId }, {
    query: {
      enabled: Boolean(examId && !studentId),
      refetchOnMount: "always",
    },
  });

  const cards = isSingle
    ? singleQuery.data?.data
      ? [singleQuery.data.data]
      : []
    : (cardsQuery.data?.data ?? []);
  const isFetching = isSingle
    ? singleQuery.isFetching
    : cardsQuery.isFetching;
  const isError = isSingle ? singleQuery.isError : cardsQuery.isError;
  const refetch = isSingle ? singleQuery.refetch : cardsQuery.refetch;
  const cardCount = cards.length;

  useEffect(() => {
    if (!autoPrint || cardCount === 0 || printedRef.current) return;
    printedRef.current = true;
    window.print();
  }, [autoPrint, cardCount]);

  const resultsHref = examId
    ? `/exams/results?exam=${encodeURIComponent(examId)}`
    : "/exams/results";

  const pageHeader = (
    <PageHeader
      title={isSingle ? "Result card" : "Result cards"}
      subtitle="Printable result card"
      breadcrumbs={[
        { title: "Exams", href: "/exams" },
        { title: "Results", href: resultsHref },
        { title: "Result card" },
      ]}
      actions={
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => router.push(resultsHref)}>
            Back to results
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Download PDF
          </Button>
          <Button onClick={() => window.print()}>Print</Button>
        </div>
      }
    />
  );

  if (!examId) {
    return (
      <div className="result-card-page">
        {pageHeader}
        <p className="rounded-md border border-border bg-background p-6 text-center text-sm text-gray">
          No exam selected. Open the results screen and choose a student to
          print a result card.
        </p>
      </div>
    );
  }

  if (isFetching && cards.length === 0) {
    return <Loader fullscreen={false} tip="Loading result card..." />;
  }

  if (isError) {
    return (
      <div className="result-card-page">
        {pageHeader}
        <div
          role="alert"
          className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load the result card.</span>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="result-card-page">
        {pageHeader}
        <p className="rounded-md border border-border bg-background p-6 text-center text-sm text-gray">
          No result cards found. Marks may not have been entered for this class
          yet.
        </p>
      </div>
    );
  }

  return (
    <div className="result-card-page">
      {pageHeader}
      <div className="result-card-sheets flex flex-col items-center gap-6 overflow-x-auto">
        {cards.map((card) => (
          <article
            key={card.student.id}
            aria-label={`Result card for ${card.student.name}`}
            className="result-card-sheet flex h-[297mm] w-[210mm] shrink-0 flex-col bg-white px-[16mm] py-[14mm] text-dark shadow-[0_1px_3px_rgba(18,38,31,0.12)]"
          >
            <ResultCardSheet
              card={card}
              failedLogo={failedLogo}
              onLogoError={setFailedLogo}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
