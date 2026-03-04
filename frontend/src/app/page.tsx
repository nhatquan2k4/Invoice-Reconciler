"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Login from "@/components/Login";
import ContractUpload from "@/components/ContractUpload";
import ContractsList from "@/components/ContractsList";
import InvoiceResultsPanel from "@/components/InvoiceResultsPanel";
import { InvoicesProvider } from "@/context/InvoicesContext";
import {
  FileText,
  Receipt,
  LogOut,
  LayoutDashboard,
  CheckCircle,
} from "lucide-react";

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [initMessage, setInitMessage] = useState("");
  const [contractRefreshKey, setContractRefreshKey] = useState(0);

  const initializeIndex = async () => {
    try {
      const apiKey = localStorage.getItem("apiKey");
      const organizationId = localStorage.getItem("organization_id");
      const projectId = localStorage.getItem("project_id");

      if (!apiKey || !organizationId || !projectId) {
        console.error("Missing required credentials for initialization");
        return;
      }

      const response = await fetch("/api/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
          "X-Organization-ID": organizationId,
          "X-Project-ID": projectId,
        },
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem("index_id", data.index_id);
        setInitMessage("Pipeline ready");
        setTimeout(() => setInitMessage(""), 3000);
      } else {
        setInitMessage("Failed to initialize pipeline.");
        setTimeout(() => setInitMessage(""), 5000);
      }
    } catch (err) {
      console.error("Error initializing index:", err);
    }
  };

  useEffect(() => {
    const storedKey = localStorage.getItem("apiKey");
    if (storedKey) {
      setIsLoggedIn(true);
      initializeIndex();
    }
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
    initializeIndex();
  };

  const handleLogout = () => {
    localStorage.removeItem("apiKey");
    localStorage.removeItem("project_id");
    localStorage.removeItem("organization_id");
    localStorage.removeItem("index_id");
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen bg-[#070b14]">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-60 bg-[#0a0f1e] border-r border-white/[0.06] flex flex-col z-20">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-white/[0.06]">
          <div className="w-8 h-8 relative flex-shrink-0">
            <Image src="/logo.png" alt="Logo" fill className="object-contain" />
          </div>
          <span className="text-white font-semibold text-sm tracking-wide">
            Invoice Reconciler
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <div className="px-3 py-1.5 mb-2">
            <span className="text-[11px] font-semibold text-white/30 uppercase tracking-widest">
              Navigation
            </span>
          </div>
          <NavItem icon={<LayoutDashboard size={16} />} label="Dashboard" active />
          <NavItem icon={<FileText size={16} />} label="Contracts" />
          <NavItem icon={<Receipt size={16} />} label="Invoices" />
        </nav>

        {/* Status message */}
        {initMessage && (
          <div className="mx-3 mb-3 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <p className="text-xs text-blue-400">{initMessage}</p>
          </div>
        )}

        {/* Logout */}
        <div className="px-3 pb-5 border-t border-white/[0.06] pt-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/[0.06] transition-all duration-150 group"
          >
            <LogOut size={16} className="group-hover:text-red-400 transition-colors" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-60 flex-1 min-h-screen">
        {/* Top header */}
        <header className="px-8 pt-8 pb-6">
          <div className="mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
            <p className="text-sm text-white/40 mt-0.5">
              Manage contracts and reconcile invoices
            </p>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <StatCard
              icon={<FileText size={18} />}
              label="Contracts Indexed"
              value="—"
              color="blue"
            />
            <StatCard
              icon={<Receipt size={18} />}
              label="Invoices Processed"
              value="—"
              color="purple"
            />
            <StatCard
              icon={<CheckCircle size={18} />}
              label="Reconciled"
              value="—"
              color="green"
            />
          </div>
        </header>

        {/* Two-column content */}
        <div className="px-8 pb-10">
          <InvoicesProvider>
            <div className="grid grid-cols-2 gap-6 items-start">
              {/* Left: Contracts */}
              <div className="space-y-4">
                <SectionLabel icon={<FileText size={14} />} label="Contracts" />
                <ContractUpload onUploadSuccess={() => setContractRefreshKey(k => k + 1)} />
                <ContractsList refreshKey={contractRefreshKey} />
              </div>

              {/* Right: Invoices */}
              <div className="space-y-4">
                <SectionLabel icon={<Receipt size={14} />} label="Invoices" />
                <InvoiceResultsPanel />
              </div>
            </div>
          </InvoicesProvider>
        </div>
      </main>
    </div>
  );
}

function NavItem({
  icon,
  label,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${active
        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
        : "text-white/50 hover:text-white hover:bg-white/[0.05]"
        }`}
    >
      {icon}
      <span>{label}</span>
      {active && (
        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400" />
      )}
    </button>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: "blue" | "purple" | "green";
}) {
  const colorMap = {
    blue: {
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
      icon: "text-blue-400",
      glow: "shadow-blue-500/10",
    },
    purple: {
      bg: "bg-purple-500/10",
      border: "border-purple-500/20",
      icon: "text-purple-400",
      glow: "shadow-purple-500/10",
    },
    green: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      icon: "text-emerald-400",
      glow: "shadow-emerald-500/10",
    },
  };
  const c = colorMap[color];
  return (
    <div
      className={`rounded-xl border ${c.border} ${c.bg} p-4 shadow-lg ${c.glow} backdrop-blur-sm`}
    >
      <div className={`${c.icon} mb-3`}>{icon}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-white/40 mt-1">{label}</div>
    </div>
  );
}

function SectionLabel({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 text-white/50">
      {icon}
      <span className="text-xs font-semibold uppercase tracking-widest">{label}</span>
      <div className="flex-1 h-px bg-white/[0.06]" />
    </div>
  );
}
