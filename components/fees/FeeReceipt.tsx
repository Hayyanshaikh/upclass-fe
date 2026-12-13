"use client";

import { useEffect, useRef } from "react";
import dayjs from "dayjs";
import { useRouter, useSearchParams } from "next/navigation";
import type { TableColumnsType } from "antd";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import Loader from "@/components/ui/Loader";
import SectionCard from "@/components/ui/SectionCard";
import Table, { TableSummary } from "@/components/ui/Table";
import { formatPeriod, formatRupees } from "@/constants/fees";
import { useFeesControllerReceipt } from "@/app/api/endpoints";
import type { ReceiptLineDto } from "@/app/api/schemas";

export default function FeeReceipt() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentId = searchParams.get("paymentId");

  const { data: response, isFetching, isError, refetch } =
    useFeesControllerReceipt(paymentId ?? "", {
      query: { enabled: Boolean(paymentId) },
    });

  const receipt = response?.data;

  const autoPrint = searchParams.get("print") === "1";
  const printedRef = useRef(false);
  useEffect(() => {
    if (!autoPrint || !receipt || printedRef.current) return;
    printedRef.current = true;
    window.print();
  }, [autoPrint, receipt]);

  const columns: TableColumnsType<ReceiptLineDto> = [
    {
      title: "Description",
      key: "description",
      render: (_, line) => (
        <span className="font-semibold text-dark">{line.description}</span>
      ),
    },
    {
      title: "Period",
      key: "period",
      render: (_, line) => (
        <div>
          <p>{formatPeriod(line.period)}</p>
          <p className="text-xs text-gray">{line.kind}</p>
        </div>
      ),
    },
    {
      title: "Amount",
      key: "amount",
      align: "right",
      render: (_, line) => (
        <span className="font-semibold text-dark">
          {formatRupees(line.amount)}
        </span>
      ),
    },
  ];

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

  const classLabel = receipt.student.sectionName
    ? `${receipt.student.className} (${receipt.student.sectionName})`
    : receipt.student.className;
  const lineRows = receipt.lines.map((line, index) => ({
    ...line,
    id: `${line.period}-${index}`,
  }));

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

      <SectionCard className="fee-receipt-card h-auto! max-w-4xl">
        <article
          aria-label={`Fee receipt for ${receipt.student.name}`}
          className="space-y-7"
        >
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-2xl font-extrabold text-dark">
                {receipt.school.name}
              </h2>
              <p className="text-sm text-gray">
                {[receipt.school.address, receipt.school.phone]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </p>
            </div>
            <div className="sm:text-right">
              <h3 className="text-base font-bold text-dark">Fee receipt</h3>
              <p className="text-sm text-gray">No. {receipt.receiptNo}</p>
              <p className="text-sm text-gray">
                Date {dayjs(receipt.paidAt).format("DD/MM/YYYY")}
              </p>
            </div>
          </header>

          <dl className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-md bg-foreground p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-gray">Student</dt>
              <dd className="mt-1 font-bold text-dark">
                {receipt.student.name}
              </dd>
            </div>
            <div>
              <dt className="text-gray">Class</dt>
              <dd className="mt-1 font-bold text-dark">
                {classLabel} · Roll {receipt.student.roll}
              </dd>
            </div>
            <div>
              <dt className="text-gray">Guardian</dt>
              <dd className="mt-1 font-bold text-dark">
                {receipt.student.guardian} · {receipt.student.phone}
              </dd>
            </div>
            <div>
              <dt className="text-gray">Payment method</dt>
              <dd className="mt-1 font-bold text-dark">
                {receipt.method}
                {receipt.reference ? ` · ${receipt.reference}` : ""}
              </dd>
            </div>
          </dl>

          <Table
            columns={columns}
            data={lineRows}
            rowKey="id"
            pagination={false}
            autoHeight
            showSearch={false}
            className="fee-receipt-table h-auto! flex-none! gap-0!"
            summary={() => (
              <TableSummary.Row className="font-bold text-dark">
                <TableSummary.Cell index={0}>Total received</TableSummary.Cell>
                <TableSummary.Cell index={1} />
                <TableSummary.Cell index={2} align="right">
                  {formatRupees(receipt.amount)}
                </TableSummary.Cell>
              </TableSummary.Row>
            )}
          />

          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="flex justify-between gap-3 sm:flex-col sm:gap-1">
              <dt className="text-gray">Discount</dt>
              <dd className="font-semibold text-dark">
                {formatRupees(receipt.discount)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 sm:flex-col sm:gap-1">
              <dt className="text-gray">Late fine</dt>
              <dd className="font-semibold text-dark">
                {formatRupees(receipt.lateFine)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 sm:flex-col sm:gap-1">
              <dt className="text-gray">Remarks</dt>
              <dd className="font-semibold text-dark">
                {receipt.remarks || "—"}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col justify-between gap-8 pt-6 text-sm text-gray sm:flex-row">
            <div className="w-44 border-t border-gray pt-2">Received by</div>
            <div className="w-44 border-t border-gray pt-2">Guardian signature</div>
          </div>
        </article>
      </SectionCard>
    </div>
  );
}
