import type { Metadata } from "next";
import { Suspense } from "react";
import CollectFee from "@/components/fees/CollectFee";

export const metadata: Metadata = { title: "Collect fee | UPCLASS" };

export default function CollectFeePage() {
  return (
    <div>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-gray">
            Loading payment form...
          </p>
        }
      >
        <CollectFee />
      </Suspense>
    </div>
  );
}
