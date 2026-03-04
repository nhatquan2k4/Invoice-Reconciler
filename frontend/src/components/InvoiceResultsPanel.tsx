"use client";

import { useInvoices } from "@/context/InvoicesContext";
import InvoiceUpload from "./InvoiceUpload";
import ReconciledInvoicesList from "./ReconciledInvoicesList";
import { FileText } from "lucide-react";

export default function InvoiceResultsPanel() {
  const { reconciledInvoices } = useInvoices();

  const allInvoices = Object.values(reconciledInvoices)
    .flat()
    .map((r) => r.invoice_data);

  return (
    <div className="space-y-4">
      <InvoiceUpload />

      {allInvoices.length > 0 ? (
        <div className="space-y-3">
          {/* Results header */}
          <div className="flex items-center gap-2 px-1">
            <span className="text-[11px] font-semibold text-white/30 uppercase tracking-widest">
              Reconciliation Results
            </span>
            <div className="flex-1 h-px bg-white/[0.06]" />
            <span className="text-[11px] text-white/25">
              {allInvoices.length} invoice{allInvoices.length > 1 ? "s" : ""}
            </span>
          </div>
          <ReconciledInvoicesList invoices={allInvoices} />
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-5 py-10 text-center">
          <FileText size={22} className="text-white/15 mx-auto mb-2.5" />
          <p className="text-xs text-white/30">No invoices reconciled yet.</p>
          <p className="text-xs text-white/20 mt-1">
            Upload an invoice — it will be checked against all contracts automatically.
          </p>
        </div>
      )}
    </div>
  );
}
