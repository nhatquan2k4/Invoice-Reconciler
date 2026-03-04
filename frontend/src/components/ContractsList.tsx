"use client";

import { useState, useEffect } from "react";
import { useInvoices } from "@/context/InvoicesContext";
import {
  ChevronDown,
  ChevronRight,
  FileText,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Contract {
  id: string;
  friendlyName: string | null;
  fileName: string;
  markdown: string;
}

export default function ContractsList({ refreshKey }: { refreshKey?: number }) {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [error, setError] = useState("");
  const [openContractId, setOpenContractId] = useState<string | null>(null);
  const { reconciledInvoices } = useInvoices();

  useEffect(() => {
    const fetchContracts = async () => {
      try {
        const apiKey = localStorage.getItem("apiKey");
        const indexId = localStorage.getItem("index_id");
        const projectId = localStorage.getItem("project_id");
        const organizationId = localStorage.getItem("organization_id");

        if (!apiKey || !indexId || !projectId || !organizationId) return;

        const response = await fetch("/api/contracts/list", {
          headers: {
            "X-API-Key": apiKey,
            "X-Index-ID": indexId,
            "X-Project-ID": projectId,
            "X-Organization-ID": organizationId,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setContracts(data);
        } else {
          setError("Failed to fetch contracts");
        }
      } catch {
        setError("Error fetching contracts");
      }
    };

    fetchContracts();
    const intervalId = setInterval(fetchContracts, 5000);
    return () => clearInterval(intervalId);
  }, [refreshKey]);

  if (error) {
    return (
      <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
        <p className="text-xs text-red-400">{error}</p>
      </div>
    );
  }

  if (contracts.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-5 py-8 text-center">
        <FileText size={24} className="text-white/15 mx-auto mb-2" />
        <p className="text-xs text-white/30">No contracts yet. Upload one above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {contracts.map((contract) => (
        <ContractCard
          key={contract.id}
          contract={contract}
          isOpen={openContractId === contract.id}
          onToggle={() =>
            setOpenContractId(openContractId === contract.id ? null : contract.id)
          }
          reconciledInvoices={reconciledInvoices[contract.id]}
        />
      ))}
    </div>
  );
}

function ContractCard({
  contract,
  isOpen,
  onToggle,
  reconciledInvoices,
}: {
  contract: Contract;
  isOpen: boolean;
  onToggle: () => void;
  reconciledInvoices?: any[];
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] overflow-hidden transition-all duration-200">
      {/* Card header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Blue left accent */}
          <div className="w-0.5 h-8 bg-blue-500/60 rounded-full flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {contract.friendlyName || contract.fileName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 ml-3 flex-shrink-0">
          {reconciledInvoices && reconciledInvoices.length > 0 && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {reconciledInvoices.length} reconciled
            </span>
          )}
          <Collapsible open={isOpen} onOpenChange={onToggle}>
            <CollapsibleTrigger asChild>
              <button className="text-white/25 hover:text-white/60 transition-colors p-1">
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            </CollapsibleTrigger>
          </Collapsible>
        </div>
      </div>

      {/* Expandable content */}
      <Collapsible open={isOpen} onOpenChange={onToggle}>
        <CollapsibleContent>
          <div className="border-t border-white/[0.06] px-4 py-4">
            {contract.markdown ? (
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-4 max-h-48 overflow-y-auto">
                <p className="text-xs font-medium text-white/30 uppercase tracking-wide mb-2">
                  Contract Preview
                </p>
                <div className="prose prose-xs prose-invert max-w-none text-xs text-white/50">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {contract.markdown}
                  </ReactMarkdown>
                </div>
              </div>
            ) : (
              <p className="text-xs text-white/25 text-center py-2">No preview available</p>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
