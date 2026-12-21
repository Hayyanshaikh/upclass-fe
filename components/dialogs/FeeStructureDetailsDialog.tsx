"use client";

import { LuCreditCard } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import StatusBadge from "@/components/ui/StatusBadge";
import { feeMonthName } from "@/constants/fee-structure";
import { formatRupees } from "@/constants/fees";
import type { FeeStructureDto } from "@/app/api/schemas";

type FeeStructureDetailsDialogProps = {
  structure: FeeStructureDto | null;
  open: boolean;
  onClose: () => void;
  afterClose?: () => void;
};

export default function FeeStructureDetailsDialog({
  structure,
  open,
  onClose,
  afterClose,
}: FeeStructureDetailsDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      onConfirm={onClose}
      afterClose={afterClose}
      footer={
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      }
      title={
        structure && (
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/10 text-primary"
              aria-hidden="true"
            >
              <LuCreditCard size={22} />
            </span>
            <div>
              <h2 className="text-lg leading-tight font-bold text-dark">
                {structure.className}
              </h2>
              <p className="mt-0.5 text-sm font-normal text-gray">
                {structure.academicYear} · {structure.feeHeads.length} fee heads
              </p>
            </div>
          </div>
        )
      }
    >
      {structure && (
        <div className="space-y-5">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {structure.feeHeads.map((head, index) => (
              <div key={`${head.name}-${index}`}>
                <dt className="text-xs text-gray">
                  {head.name}
                  <span className="ml-1.5 text-gray">
                    {head.billingType === "Yearly" && head.applyMonth
                      ? `Yearly · ${feeMonthName(head.applyMonth)}`
                      : head.billingType}
                  </span>
                </dt>
                <dd className="mt-1 text-sm font-semibold text-dark">
                  {formatRupees(head.amount)}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-xs text-gray">Monthly total</dt>
              <dd className="mt-1 text-sm font-bold text-dark">
                {formatRupees(structure.monthlyTotal)}
              </dd>
            </div>
            {structure.yearlyTotal > 0 && (
              <div>
                <dt className="text-xs text-gray">Yearly total</dt>
                <dd className="mt-1 text-sm font-bold text-dark">
                  {formatRupees(structure.yearlyTotal)}
                </dd>
              </div>
            )}
            {structure.oneTimeTotal > 0 && (
              <div>
                <dt className="text-xs text-gray">One-time total</dt>
                <dd className="mt-1 text-sm font-bold text-dark">
                  {formatRupees(structure.oneTimeTotal)}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-gray">Due day</dt>
              <dd className="mt-1 text-sm font-semibold text-dark">
                Day {structure.dueDay}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Late fine</dt>
              <dd className="mt-1 text-sm font-semibold text-dark">
                {formatRupees(structure.lateFine)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Grace period</dt>
              <dd className="mt-1 text-sm font-semibold text-dark">
                {structure.gracePeriod > 0
                  ? `${structure.gracePeriod} days`
                  : "None"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Sibling discount</dt>
              <dd className="mt-1 text-sm font-semibold text-dark">
                {structure.siblingDiscount}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray">Status</dt>
              <dd className="mt-1">
                <StatusBadge
                  variant={
                    structure.status === "Active" ? "success" : "neutral"
                  }
                >
                  {structure.status}
                </StatusBadge>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Dialog>
  );
}
