"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { UploadCloud, X, FileText, Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useInvoices } from "@/context/InvoicesContext";
import { cn } from "@/lib/utils";

interface UploadedFile {
  fileName: string;
  job_id: string;
  status: "pending" | "success" | "error";
  reconciling?: boolean;
}

interface InvoiceUploadProps {
  contractId?: string; // optional: which contract to reconcile against
}

export default function InvoiceUpload({ contractId }: InvoiceUploadProps) {
  const { addReconciledInvoice } = useInvoices();
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const reconciliationStartedRef = useRef<Set<string>>(new Set());

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    setFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
  };

  const removeFile = (index: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== index));

  // Poll job status
  useEffect(() => {
    if (uploadedFiles.length === 0) return;
    const pendingFiles = uploadedFiles.filter((f) => f.status === "pending");
    if (pendingFiles.length === 0) return;

    const apiKey = localStorage.getItem("apiKey");
    const organizationId = localStorage.getItem("organization_id");
    if (!apiKey) return;

    const intervals: NodeJS.Timeout[] = [];

    pendingFiles.forEach((file) => {
      const interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/invoices/status?job_id=${file.job_id}`, {
            headers: {
              "X-API-Key": apiKey,
              ...(organizationId ? { "X-Organization-ID": organizationId } : {}),
            },
          });
          if (res.ok) {
            const data = await res.json();
            if (data.status === "SUCCESS") {
              if (!reconciliationStartedRef.current.has(file.job_id)) {
                reconciliationStartedRef.current.add(file.job_id);
                startReconciliation(file.job_id);
              }
              setUploadedFiles((prev) =>
                prev.map((f) => (f.job_id === file.job_id ? { ...f, status: "success" } : f))
              );
              clearInterval(interval);
            } else if (data.status === "ERROR" || data.status === "CANCELLED") {
              setUploadedFiles((prev) =>
                prev.map((f) => (f.job_id === file.job_id ? { ...f, status: "error" } : f))
              );
              clearInterval(interval);
            }
          } else {
            setUploadedFiles((prev) =>
              prev.map((f) => (f.job_id === file.job_id ? { ...f, status: "error" } : f))
            );
            clearInterval(interval);
          }
        } catch (err) {
          console.error(`Polling error for job ${file.job_id}:`, err);
        }
      }, 3000);
      intervals.push(interval);
    });

    return () => intervals.forEach(clearInterval);
  }, [uploadedFiles]);

  const startReconciliation = async (jobId: string) => {
    const apiKey = localStorage.getItem("apiKey");
    const indexId = localStorage.getItem("index_id");
    const projectId = localStorage.getItem("project_id");
    const organizationId = localStorage.getItem("organization_id");
    if (!apiKey) return;

    setUploadedFiles((prev) =>
      prev.map((f) => (f.job_id === jobId ? { ...f, reconciling: true } : f))
    );

    try {
      const res = await fetch(`/api/invoices/reconcile?job_id=${jobId}`, {
        headers: {
          "X-API-Key": apiKey,
          "X-Index-ID": indexId || "",
          "X-Project-ID": projectId || "",
          "X-Organization-ID": organizationId || "",
        },
      });
      if (res.ok) {
        const data = await res.json();
        const invoiceFile = uploadedFiles.find(f => f.job_id === jobId);
        addReconciledInvoice(data.contractId, {
          ...data,
          friendlyName: invoiceFile?.fileName || data.friendlyName,
        });
      }
    } catch (err) {
      console.error("Reconciliation error:", err);
      reconciliationStartedRef.current.delete(jobId);
    } finally {
      setUploadedFiles((prev) =>
        prev.map((f) => (f.job_id === jobId ? { ...f, reconciling: false } : f))
      );
    }
  };

  useEffect(() => () => { reconciliationStartedRef.current.clear(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const apiKey = localStorage.getItem("apiKey");
      const indexId = localStorage.getItem("index_id");
      const projectId = localStorage.getItem("project_id");
      const organizationId = localStorage.getItem("organization_id");

      if (!apiKey || !indexId || !projectId || !organizationId) {
        setError("Missing credentials. Please log in again.");
        return;
      }

      const formData = new FormData();
      files.forEach((file, index) => formData.append(`file_${index}`, file));
      formData.append("fileNames", JSON.stringify(files.map((f) => f.name)));

      const res = await fetch("/api/invoices/upload", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "X-Index-ID": indexId,
          "X-Project-ID": projectId,
          "X-Organization-ID": organizationId,
        },
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.files && Array.isArray(data.files)) {
          setUploadedFiles((prev) => [
            ...prev,
            ...data.files.map((f: { fileName: string; job_id: string }) => ({
              ...f,
              status: "pending" as const,
            })),
          ]);
        }
        setSuccess("Invoices uploaded — processing...");
        setFiles([]);
        setTimeout(() => setSuccess(""), 4000);
      } else {
        const data = await res.json();
        setError(data.error || "Upload failed");
      }
    } catch {
      setError("Error uploading invoices");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.06]">
        <UploadCloud size={15} className="text-purple-400" />
        <span className="text-sm font-semibold text-white">Upload Invoices</span>
      </div>

      <div className="px-4 pb-4 pt-4 space-y-4">
        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById("invoiceFileInput")?.click()}
          className={cn(
            "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200",
            dragActive
              ? "border-purple-500/60 bg-purple-500/[0.06]"
              : "border-white/[0.10] hover:border-white/20 hover:bg-white/[0.02]"
          )}
        >
          <div className="flex flex-col items-center gap-2">
            <div className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center transition-colors",
              dragActive ? "bg-purple-500/15" : "bg-white/[0.05]"
            )}>
              <UploadCloud size={18} className={dragActive ? "text-purple-400" : "text-white/30"} />
            </div>
            <p className="text-sm text-white/50">
              <span className="text-purple-400 font-medium">Click to upload</span> or drag & drop
            </p>
            <p className="text-xs text-white/25">Invoice files (PDF, DOCX...)</p>
          </div>
          <input id="invoiceFileInput" type="file" multiple className="hidden" onChange={handleFileChange} />
        </div>

        {/* Selected files */}
        {files.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-white/30 uppercase tracking-wide font-medium">
              Selected ({files.length})
            </p>
            {files.map((file, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={12} className="text-purple-400 flex-shrink-0" />
                  <span className="text-xs text-white/60 truncate">{file.name}</span>
                </div>
                <button type="button" onClick={() => removeFile(i)} className="text-white/20 hover:text-red-400 transition-colors ml-2">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Processing status */}
        {uploadedFiles.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-white/30 uppercase tracking-wide font-medium">Processing</p>
            {uploadedFiles.map((file, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={12} className="text-white/25 flex-shrink-0" />
                  <span className="text-xs text-white/50 truncate">{file.fileName}</span>
                </div>
                <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                  {file.reconciling ? (
                    <span className="flex items-center gap-1.5 text-xs text-blue-400">
                      <Loader2 size={11} className="animate-spin" />
                      <span>Reconciling</span>
                    </span>
                  ) : file.status === "pending" ? (
                    <span className="flex items-center gap-1.5 text-xs text-amber-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      <span>Parsing</span>
                    </span>
                  ) : file.status === "success" ? (
                    <span className="flex items-center gap-1.5 text-xs text-emerald-400">
                      <CheckCircle2 size={12} />
                      <span>Done</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-xs text-red-400">
                      <XCircle size={12} />
                      <span>Error</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Feedback */}
        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-xs text-red-400">{error}</p>
          </div>
        )}
        {success && (
          <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-xs text-emerald-400">{success}</p>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={files.length === 0 || uploading}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-purple-500/15"
        >
          {uploading ? (
            <><Loader2 size={14} className="animate-spin" /><span>Uploading...</span></>
          ) : (
            <span>Upload {files.length > 0 ? `(${files.length})` : "Invoices"}</span>
          )}
        </button>
      </div>
    </div>
  );
}
