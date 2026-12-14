"use client";

import { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import { LuGraduationCap, LuWallet } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import { formatPeriod, formatRupees } from "@/constants/fees";
import { useFeesControllerReceipt } from "@/app/api/endpoints";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function numberToWords(value: number): string {
  if (value === 0) return "";
  if (value < 20) return ONES[value];
  if (value < 100) {
    return `${TENS[Math.floor(value / 10)]}${value % 10 ? ` ${ONES[value % 10]}` : ""}`;
  }
  if (value < 1000) {
    return `${ONES[Math.floor(value / 100)]} Hundred${value % 100 ? ` ${numberToWords(value % 100)}` : ""}`;
  }
  if (value < 100000) {
    return `${numberToWords(Math.floor(value / 1000))} Thousand${value % 1000 ? ` ${numberToWords(value % 1000)}` : ""}`;
  }
  if (value < 10000000) {
    return `${numberToWords(Math.floor(value / 100000))} Lakh${value % 100000 ? ` ${numberToWords(value % 100000)}` : ""}`;
  }
  return `${numberToWords(Math.floor(value / 10000000))} Crore${value % 10000000 ? ` ${numberToWords(value % 10000000)}` : ""}`;
}

function amountInWords(value: number): string {
  const rupees = Math.floor(value);
  const paise = Math.round((value - rupees) * 100);
  const rupeeWords = numberToWords(rupees) || "Zero";
  const paiseWords = paise > 0 ? ` and ${numberToWords(paise)} Paise` : "";
  return `Rupees ${rupeeWords}${paiseWords} Only`;
}

function ReceiptStamp({ settled }: { settled: boolean }) {
  const label = settled ? "PAID" : "PARTIAL";
  const color = settled ? "#1b7a3d" : "#8a5a00";
  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`${label} stamp`}
      className="size-48"
    >
      <defs>
        <path
          id="receipt-stamp-top-arc"
          d="M 52,160 A 108,108 0 1,1 268,160"
        />
        <path
          id="receipt-stamp-bottom-arc"
          d="M 268,160 A 108,108 0 1,1 52,160"
        />
        <mask id="receipt-stamp-distress-mask">
          <rect x="0" y="0" width="320" height="320" fill="white" />
          <g fill="black">
            <circle cx="95" cy="34" r="1.4" />
            <circle cx="98" cy="33" r="0.9" />
            <circle cx="222" cy="32" r="1.3" />
            <circle cx="288" cy="108" r="1.5" />
            <circle cx="290" cy="112" r="0.9" />
            <circle cx="275" cy="242" r="1.4" />
            <circle cx="145" cy="301" r="1.6" />
            <circle cx="149" cy="300" r="1.0" />
            <circle cx="48" cy="245" r="1.3" />
            <circle cx="24" cy="142" r="1.5" />
            <circle cx="62" cy="76" r="1.2" />
            <circle cx="104" cy="146" r="1.2" />
            <circle cx="106" cy="166" r="0.9" />
            <circle cx="143" cy="152" r="1.1" />
            <circle cx="147" cy="171" r="1.3" />
            <circle cx="180" cy="148" r="1.0" />
            <circle cx="212" cy="155" r="1.3" />
            <circle cx="216" cy="170" r="0.9" />
            <circle cx="224" cy="162" r="1.1" />
            <circle cx="118" cy="43" r="1.1" />
            <circle cx="245" cy="78" r="1.0" />
            <circle cx="246" cy="185" r="1.2" />
            <circle cx="122" cy="238" r="1.1" />
            <circle cx="76" cy="135" r="1.0" />
          </g>
        </mask>
      </defs>
      <g
        transform="translate(160, 160) rotate(-8) translate(-160, -160)"
        mask="url(#receipt-stamp-distress-mask)"
        fill={color}
        stroke={color}
      >
        <circle cx="160" cy="160" r="142" fill="none" strokeWidth="8" />
        <circle cx="160" cy="160" r="126" fill="none" strokeWidth="2.5" />
        <circle cx="160" cy="160" r="88" fill="none" strokeWidth="2" />
        <text
          fontFamily="'Arial Black', Impact, sans-serif"
          fontSize="16"
          fontWeight="900"
          letterSpacing="5"
          stroke="none"
        >
          <textPath
            href="#receipt-stamp-top-arc"
            startOffset="50%"
            textAnchor="middle"
          >
            THANK YOU
          </textPath>
        </text>
        <text
          fontFamily="'Arial Black', Impact, sans-serif"
          fontSize="15"
          fontWeight="900"
          letterSpacing="5"
          stroke="none"
        >
          <textPath
            href="#receipt-stamp-bottom-arc"
            startOffset="50%"
            textAnchor="middle"
          >
            PAYMENT RECEIVED
          </textPath>
        </text>
        <polygon
          points="44,154 46.2,158.8 51.4,159.4 47.5,162.8 48.7,168 44,165.2 39.3,168 40.5,162.8 36.6,159.4 41.8,158.8"
          stroke="none"
        />
        <polygon
          points="276,154 278.2,158.8 283.4,159.4 279.5,162.8 280.7,168 276,165.2 271.3,168 272.5,162.8 268.6,159.4 273.8,158.8"
          stroke="none"
        />
        <text
          x="160"
          y={settled ? 177 : 170}
          fontFamily="'Arial Black', Impact, sans-serif"
          fontSize={settled ? 48 : 27}
          fontWeight="900"
          letterSpacing={settled ? 4 : 1}
          textAnchor="middle"
          stroke="none"
        >
          {label}
        </text>
      </g>
    </svg>
  );
}

export default function FeeReceipt() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentId = searchParams.get("paymentId");

  const { data: response, isFetching, isError, refetch } =
    useFeesControllerReceipt(paymentId ?? "", {
      query: { enabled: Boolean(paymentId) },
    });

  const receipt = response?.data;
  const [failedLogo, setFailedLogo] = useState<string | null>(null);

  const autoPrint = searchParams.get("print") === "1";
  const printedRef = useRef(false);
  useEffect(() => {
    if (!autoPrint || !receipt || printedRef.current) return;
    printedRef.current = true;
    window.print();
  }, [autoPrint, receipt]);

  if (!paymentId) {
    return (
      <div className="fee-receipt-page">
        <PageHeader
          title="Fee receipt"
          subtitle="Printable receipt"
          breadcrumbs={[{ title: "Fees", href: "/fees" }, { title: "Receipt" }]}
        />
        <p className="rounded-md border border-border bg-background p-6 text-center text-sm text-gray">
          No payment selected. Open the fees register and choose a payment to
          print its receipt.
        </p>
      </div>
    );
  }

  if (isFetching && !receipt) {
    return <Loader fullscreen={false} tip="Loading receipt..." />;
  }

  if (isError || !receipt) {
    return (
      <div className="fee-receipt-page">
        <PageHeader
          title="Fee receipt"
          subtitle="Printable receipt"
          breadcrumbs={[{ title: "Fees", href: "/fees" }, { title: "Receipt" }]}
        />
        <div
          role="alert"
          className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load this receipt.</span>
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

  const periods = [...new Set(receipt.lines.map((line) => line.period))];
  const monthLabel = periods.length
    ? periods.map(formatPeriod).join(", ")
    : dayjs(receipt.paidAt).format("MMMM YYYY");
  const classLabel = receipt.student.sectionName
    ? `${receipt.student.className}-${receipt.student.sectionName}`
    : receipt.student.className;
  const settled = receipt.balance <= 0;
  const multiplePeriods = periods.length > 1;
  const itemRows = receipt.lines.flatMap((line, lineIndex) =>
    line.heads.length
      ? line.heads.map((head, headIndex) => ({
          key: `${lineIndex}-${headIndex}`,
          label: multiplePeriods
            ? `${head.name} · ${formatPeriod(line.period)}`
            : head.name,
          amount: head.amount,
        }))
      : [
          {
            key: `${lineIndex}-fallback`,
            label: multiplePeriods
              ? `${line.description} · ${formatPeriod(line.period)}`
              : line.description,
            amount: Number((line.amount - line.lateFine).toFixed(2)),
          },
        ],
  );

  return (
    <div className="fee-receipt-page">
      <PageHeader
        title="Fee receipt"
        subtitle="Printable receipt"
        breadcrumbs={[{ title: "Fees", href: "/fees" }, { title: "Receipt" }]}
        actions={
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => router.push("/fees")}>
              Back to fees
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              Download PDF
            </Button>
            <Button onClick={() => window.print()}>Print</Button>
          </div>
        }
      />

      <div className="flex justify-center overflow-x-auto">
        <article
          aria-label={`Fee receipt for ${receipt.student.name}`}
          className="fee-receipt-sheet flex h-[297mm] w-[210mm] shrink-0 flex-col bg-white px-[16mm] py-[14mm] text-dark shadow-[0_1px_3px_rgba(18,38,31,0.12)]"
        >
          <header className="flex items-start justify-between gap-4 border-b-[3px] border-primary pb-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f0a03a] text-white">
                {receipt.school.logo && failedLogo !== receipt.school.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={receipt.school.logo}
                    alt={`${receipt.school.name} logo`}
                    className="size-full object-cover"
                    onError={() => setFailedLogo(receipt.school.logo ?? null)}
                  />
                ) : (
                  <LuGraduationCap size={28} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="text-xl leading-tight font-extrabold tracking-tight uppercase">
                  {receipt.school.name}
                </h2>
                <p className="mt-1 text-xs text-gray">
                  {[receipt.school.address, receipt.school.phone]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1 text-[10px] font-bold tracking-[0.22em] text-white">
                <LuWallet size={13} aria-hidden="true" />
                FEE RECEIPT
              </span>
              <p className="mt-2 font-mono text-sm font-bold">
                {receipt.receiptNo}
              </p>
              <p className="text-xs text-gray">
                {dayjs(receipt.paidAt).format("DD MMM YYYY")}
              </p>
            </div>
          </header>

          <section className="mt-5 grid grid-cols-4 overflow-hidden rounded-md border border-border text-sm">
            {[
              {
                label: "Student",
                value: receipt.student.name,
                className: "col-span-2 border-r border-b",
                mono: false,
              },
              {
                label: "Class",
                value: classLabel,
                className: "border-r border-b",
                mono: true,
              },
              {
                label: "Roll No",
                value: receipt.student.roll,
                className: "border-b",
                mono: true,
              },
              {
                label: "Guardian",
                value: receipt.student.guardian,
                className: "col-span-2 border-r",
                mono: false,
              },
              {
                label: "Fee Month",
                value: monthLabel,
                className: "border-r",
                mono: true,
              },
              {
                label: "Paid Via",
                value: receipt.method,
                className: "",
                mono: true,
              },
            ].map((cell) => (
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
                    Fee Particulars
                  </th>
                  <th className="px-4 py-2.5 text-right text-[10px] font-bold tracking-[0.15em] uppercase">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {itemRows.map((item, index) => (
                  <tr key={item.key} className="border-t border-border">
                    <td className="px-3 py-2.5 text-center text-xs text-gray">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{item.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {formatRupees(item.amount)}
                    </td>
                  </tr>
                ))}
                {receipt.lateFine > 0 && (
                  <tr className="border-t border-border">
                    <td className="px-3 py-2.5 text-center text-xs text-gray">
                      {itemRows.length + 1}
                    </td>
                    <td className="px-3 py-2.5 font-medium">Late Fine</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {formatRupees(receipt.lateFine)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          {receipt.discount > 0 && (
            <p className="mt-2 text-right text-xs text-gray">
              Discount applied: {formatRupees(receipt.discount)}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-4 rounded-md bg-primary px-5 py-3.5 text-white">
            <span className="text-[11px] font-bold tracking-[0.22em] uppercase">
              Total Paid
            </span>
            <span className="font-mono text-2xl font-extrabold tracking-tight">
              {formatRupees(receipt.amount)}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2 rounded-md border border-border bg-foreground px-4 py-2.5 text-xs">
            <span className="shrink-0 text-[10px] font-bold tracking-wider text-gray uppercase">
              Amount in words:
            </span>
            <span className="font-semibold">
              {amountInWords(receipt.amount)}
            </span>
          </div>

          <div className="flex flex-1 items-center justify-center py-4">
            <ReceiptStamp settled={settled} />
          </div>

          <div>
            <div className="flex items-end justify-between gap-6">
              <div className="w-52 border-t border-dark/50 pt-2 text-center text-xs text-gray">
                Received By
              </div>
              <div className="w-52 border-t border-dark/50 pt-2 text-center text-xs text-gray">
                Signature / Stamp
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-base font-bold">Thank You!</p>
              <p className="mt-1 text-xs text-gray">
                This is a computer-generated receipt. Please keep it safe for your
                records.
              </p>
            </div>

            <footer className="mt-5 border-t border-dashed border-gray/40 pt-3">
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
        </article>
      </div>
    </div>
  );
}
