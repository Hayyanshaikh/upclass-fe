"use client";

import { LuPrinter } from "react-icons/lu";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileIconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  feeOverallStatusLabel,
  feeStatusVariants,
  formatDate,
  formatPeriod,
  formatRupees,
} from "@/constants/fees";
import type { FeeDetailDto } from "@/app/api/schemas";

type MobileFeeDetailsSheetProps = {
  open: boolean;
  fee: FeeDetailDto | null;
  loading?: boolean;
  canCollect?: boolean;
  onClose: () => void;
  onCollect: () => void;
  onPrintReceipt: (paymentId: string) => void;
};

export default function MobileFeeDetailsSheet({
  open,
  fee,
  loading = false,
  canCollect = true,
  onClose,
  onCollect,
  onPrintReceipt,
}: MobileFeeDetailsSheetProps) {
  const collectDisabled = !fee || fee.studentStatus === "Paid" || !canCollect;

  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Fee details"
      closeLabel="Close fee details"
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {loading || !fee ? (
          <p role="status" className="text-sm text-gray">
            Loading fee details...
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/10 font-bold text-primary"
                aria-hidden="true"
              >
                {fee.studentName.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-dark">
                  {fee.studentName}
                </p>
                <p className="truncate text-xs text-gray">
                  Roll {fee.roll} · {fee.className}
                  {fee.sectionName ? ` (${fee.sectionName})` : ""} ·{" "}
                  {formatPeriod(fee.period)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-foreground p-3 text-sm">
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
              <h3 className="mb-2 text-sm font-extrabold text-dark">Payments</h3>
              {fee.payments.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-3 py-2.5 text-xs text-gray">
                  No payments recorded for this month yet.
                </p>
              ) : (
                <ul role="list" className="flex flex-col gap-2">
                  {fee.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-dark">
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
                      <MobileIconButton
                        variant="secondary"
                        label={`Receipt for ${payment.receiptNo}`}
                        onClick={() => onPrintReceipt(payment.id)}
                      >
                        <LuPrinter size={18} aria-hidden="true" />
                      </MobileIconButton>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Button fullWidth variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button fullWidth disabled={collectDisabled} onClick={onCollect}>
          Collect fee
        </Button>
      </div>
    </MobileSheet>
  );
}
