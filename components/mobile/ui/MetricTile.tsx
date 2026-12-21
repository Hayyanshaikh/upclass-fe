import type { MobileMetric } from "@/types/mobile-dashboard";

const tones = {
  primary: "bg-primary/10 text-primary",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-secondary/20 text-warning",
};

const valueSizes = {
  short: "text-base",
  medium: "text-sm",
  long: "text-[11px]",
};

function valueSizeClass(value: string) {
  if (value.length > 8) return valueSizes.long;
  if (value.length > 5) return valueSizes.medium;
  return valueSizes.short;
}

export default function MetricTile({
  label,
  value,
  icon: Icon,
  tone,
}: MobileMetric) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-background p-2.5">
      <span
        className={`flex size-6 items-center justify-center rounded-sm ${tones[tone]}`}
      >
        <Icon size={13} aria-hidden="true" />
      </span>
      <p
        className={`mt-1.5 leading-none font-extrabold whitespace-nowrap tabular-nums text-dark ${valueSizeClass(value)}`}
      >
        {value}
      </p>
      <p className="mt-1 text-[11px] leading-4 font-semibold text-gray">
        {label}
      </p>
    </div>
  );
}
