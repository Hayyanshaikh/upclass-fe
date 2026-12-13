"use client";

import { LuPrinter } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDate, formatPeriod, formatRupees, feeOverallStatusLabel, feeStatusVariants } from "@/constants/fees";
import type { FeeDetailDto } from "@/app/api/schemas";

type FeeDetailsDialogProps = {
  fee: FeeDetailDto | null;
  open: boolean;
  loading?: boolean;
  canCollect?: boolean;
  onClose: () => void;
  onCollect: () => void;
  onPrintReceipt: (paymentId: string) => void;
  afterClose?: () => void;
};

export default function FeeDetailsDialog({
  fee,
  open,
  loading = false,
  canCollect = true,
  onClose,
  onCollect,
  onPrintReceipt,
  afterClose,
}: FeeDetailsDialogProps) {
  const collectDisabled =
    !fee || fee.studentStatus === "Paid" || !canCollect;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onConfirm={onCollect}
      afterClose={afterClose}
      width={640}
      okText="Collect fee"
      confirmDisabled={collectDisabled}
      cancelText="Close"
      title={
        fee ? (
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
              aria-hidden="true"
            >
              {fee.studentName.charAt(0)}
            </span>
            <div className="min-w-0">
              <h2 className="text-lg leading-tight font-bold text-dark">
                {fee.studentName}
              </h2>
              <p className="mt-0.5 text-sm font-normal text-gray">
                Roll {fee.roll} · {fee.className}
                {fee.sectionName ? ` (${fee.sectionName})` : ""} ·{" "}
                {formatPeriod(fee.period)}
              </p>
            </div>
          </div>
        ) : (
          "Fee details"
        )
      }
    >
      {loading || !fee ? (
        <p role="status" className="text-sm text-gray">
          Loading fee details...
        </p>
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-md bg-foreground p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-gray">Total</dt>
              <dd className="mt-1 font-bold text-dark">
                {formatRupees(fee.total)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Paid</dt>
              <dd className="mt-1 font-bold text-dark">
                {formatRupees(fee.paid)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Discount</dt>
              <dd className="mt-1 font-bold text-dark">
                {formatRupees(fee.discount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Balance</dt>
              <dd className="mt-1 font-bold text-dark">
                {formatRupees(fee.balance)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Late fine</dt>
              <dd className="mt-1 font-bold text-dark">
                {formatRupees(fee.lateFine)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Fee type</dt>
              <dd className="mt-1">
                <StatusBadge variant="neutral">{fee.kind}</StatusBadge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Status</dt>
              <dd className="mt-1">
                <StatusBadge variant={feeStatusVariants[fee.status]}>
                  {fee.status}
                </StatusBadge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Student fees</dt>
              <dd className="mt-1">
                <StatusBadge variant={feeStatusVariants[fee.studentStatus]}>
                  {feeOverallStatusLabel(fee.studentStatus)}
                </StatusBadge>
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="mb-3 text-sm font-extrabold text-dark">Payments</h3>
            {fee.payments.length === 0 ? (
              <p className="rounded-md border border-dashed border-border px-4 py-3 text-sm text-gray">
                No payments recorded for this month yet.
              </p>
            ) : (
              <ul role="list" className="space-y-2">
                {fee.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-dark">
                        {payment.receiptNo} · {formatRupees(payment.amount)}
                      </p>
                      <p className="text-xs text-gray">
                        {formatDate(payment.paidAt)} · {payment.method}
                        {payment.lateFine > 0
                          ? ` · Fine ${formatRupees(payment.lateFine)}`
                          : ""}
                        {payment.discount > 0
                          ? ` · Discount ${formatRupees(payment.discount)}`
                          : ""}
                      </p>
                    </div>
                    <Button
                      variant="text"
                      onClick={() => onPrintReceipt(payment.id)}
                    >
                      <LuPrinter aria-hidden="true" />
                      Receipt
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
