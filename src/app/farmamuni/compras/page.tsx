import { Suspense } from "react";
import VerCompras from "@/components/(base)/compras/VerCompras";

// Módulo de compras
export default function ComprasPage() {
  return (
    <Suspense fallback={null}>
      <VerCompras />
    </Suspense>
  );
}
