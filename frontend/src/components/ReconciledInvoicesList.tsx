'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ReconciledInvoice {
  status: 'success' | 'failure';
  friendlyName: string;
  due_date?: string;
  total_due?: number;
  errors?: string[];
  markdown?: string;
}

interface ReconciledInvoicesListProps {
  invoices: ReconciledInvoice[];
}

export default function ReconciledInvoicesList({ invoices }: ReconciledInvoicesListProps) {
  const sorted = [...invoices].sort((a, b) => {
    if (!a.due_date && !b.due_date) return 0;
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
  });
  return (
    <div className="space-y-2">
      {sorted.map((inv, i) => <InvoiceItem key={i} invoice={inv} />)}
    </div>
  );
}

function InvoiceItem({ invoice }: { invoice: ReconciledInvoice }) {
  const [showErrors, setShowErrors] = useState(false);
  const [showMarkdown, setShowMarkdown] = useState(false);
  const isSuccess = invoice.status === 'success';

  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      {/* Main row */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Status dot */}
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isSuccess ? 'bg-emerald-400' : 'bg-red-400'}`} />
          <div className="min-w-0">
            <p className="text-sm text-white/80 font-medium truncate">{invoice.friendlyName}</p>
            {invoice.due_date && !isNaN(new Date(invoice.due_date).getTime()) && (
              <p className="text-xs text-white/30 mt-0.5">
                Due {new Date(invoice.due_date).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 ml-3 flex-shrink-0">
          {/* Amount */}
          {isSuccess && invoice.total_due != null && (
            <span className="text-sm font-bold text-white">
              ${invoice.total_due.toFixed(2)}
            </span>
          )}

          {/* Status badge */}
          {isSuccess ? (
            <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              <CheckCircle2 size={10} />
              Match
            </span>
          ) : (
            <button
              onClick={() => setShowErrors(!showErrors)}
              className="flex items-center gap-1 text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full hover:bg-red-500/15 transition-colors"
            >
              <XCircle size={10} />
              Failed
              {showErrors ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
            </button>
          )}

          {/* Markdown toggle */}
          {invoice.markdown && (
            <button
              onClick={() => setShowMarkdown(!showMarkdown)}
              className="text-white/20 hover:text-white/50 transition-colors"
            >
              {showMarkdown ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* Errors */}
      {showErrors && invoice.errors && invoice.errors.length > 0 && (
        <div className="border-t border-white/[0.06] px-4 py-3 bg-red-500/[0.04]">
          <ul className="space-y-1">
            {invoice.errors.map((err, i) => (
              <li key={i} className="text-xs text-red-400 flex items-start gap-1.5">
                <span className="mt-0.5 flex-shrink-0">•</span>
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Markdown */}
      {showMarkdown && invoice.markdown && (
        <div className="border-t border-white/[0.06] px-4 py-3 bg-white/[0.02] max-h-40 overflow-y-auto">
          <div className="prose prose-xs prose-invert max-w-none text-xs text-white/40">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{invoice.markdown}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
