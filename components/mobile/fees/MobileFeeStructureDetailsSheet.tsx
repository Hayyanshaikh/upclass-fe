"use client";

import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import { feeMonthName } from "@/constants/fee-structure";
import { formatRupees } from "@/constants/fees";
import type { FeeStructureDto } from "@/app/api/schemas";

type MobileFeeStructureDetailsSheetProps = {
  open: boolean;
  structure: FeeStructureDto | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: () => void;
};

export default function MobileFeeStructureDetailsSheet({
  open,
  structure,
  canEdit = false,
  onClose,
  onEdit,
}: MobileFeeStructureDetailsSheetProps) {
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Fee structure"
      closeLabel="Close fee structure details"
    >
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {structure && (
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-dark">
                  {structure.className}
                </h3>
                <StatusBadge
                  variant={
                    structure.status === "Active" ? "success" : "neutral"
                  }
                >
                  {structure.status}
                </StatusBadge>
              </div>
              <p className="mt-0.5 text-xs text-gray">
                {structure.academicYear} · {structure.feeHeads.length} fee heads
              </p>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-extrabold text-dark">Fee heads</h4>
              <ul
                role="list"
                className="divide-y divide-border overflow-hidden rounded-lg border border-border"
              >
                {structure.feeHeads.map((head, index) => (
                  <li
                    key={`${head.name}-${index}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dark">
                        {head.name}
                      </p>
                      <p className="text-xs text-gray">
                        {head.billingType === "Yearly" && head.applyMonth
                          ? `Yearly · ${feeMonthName(head.applyMonth)}`
                          : head.billingType}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-dark">
                      {formatRupees(head.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-foreground p-3 text-sm">
              <div>
                <dt className="text-xs text-gray">Monthly total</dt>
                <dd className="mt-1 font-bold text-dark">
                  {formatRupees(structure.monthlyTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Yearly total</dt>
                <dd className="mt-1 font-bold text-dark">
                  {formatRupees(structure.yearlyTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">One-time total</dt>
                <dd className="mt-1 font-bold text-dark">
                  {formatRupees(structure.oneTimeTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Due day</dt>
                <dd className="mt-1 font-semibold text-dark">
                  Day {structure.dueDay}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Late fine</dt>
                <dd className="mt-1 font-semibold text-dark">
                  {formatRupees(structure.lateFine)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Grace period</dt>
                <dd className="mt-1 font-semibold text-dark">
                  {structure.gracePeriod > 0
                    ? `${structure.gracePeriod} days`
                    : "None"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray">Sibling discount</dt>
                <dd className="mt-1 font-semibold text-dark">
                  {structure.siblingDiscount}%
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Button fullWidth variant="secondary" onClick={onClose}>
          Close
        </Button>
        {canEdit && (
          <Button fullWidth onClick={onEdit}>
            Edit fee structure
          </Button>
        )}
      </div>
    </MobileSheet>
  );
}
