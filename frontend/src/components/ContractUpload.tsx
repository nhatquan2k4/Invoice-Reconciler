"use client";

import { useState, useCallback } from "react";
import { UploadCloud, X, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function ContractUpload({ className, onUploadSuccess }: { className?: string; onUploadSuccess?: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...droppedFiles]);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => setDragActive(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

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

      const response = await fetch("/api/contracts/upload", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "X-Index-ID": indexId,
          "X-Project-ID": projectId,
          "X-Organization-ID": organizationId,
        },
        body: formData,
      });

      if (response.ok) {
        setSuccess(`${files.length} contract(s) uploaded successfully`);
        setFiles([]);
        onUploadSuccess?.();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        const data = await response.json();
        setError(data.error || "Upload failed");
      }
    } catch {
      setError("Error uploading files");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn("rounded-xl border border-white/[0.07] bg-white/[0.03] overflow-hidden", className)}>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        {/* Header */}
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-2.5">
              <UploadCloud size={16} className="text-blue-400" />
              <span className="text-sm font-semibold text-white">Upload Contracts</span>
            </div>
            {isOpen ? (
              <ChevronDown size={15} className="text-white/30" />
            ) : (
              <ChevronRight size={15} className="text-white/30" />
            )}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="px-5 pb-5 border-t border-white/[0.06]">
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              {/* Drop zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById("contractFileInput")?.click()}
                className={cn(
                  "relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200",
                  dragActive
                    ? "border-blue-500/60 bg-blue-500/[0.06]"
                    : "border-white/[0.10] hover:border-white/20 hover:bg-white/[0.02]"
                )}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                    dragActive ? "bg-blue-500/15" : "bg-white/[0.05]"
                  )}>
                    <UploadCloud size={20} className={dragActive ? "text-blue-400" : "text-white/30"} />
                  </div>
                  <div>
                    <p className="text-sm text-white/60">
                      <span className="text-blue-400 font-medium">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-white/30 mt-0.5">PDF, DOCX, and more</p>
                  </div>
                </div>
                <input
                  id="contractFileInput"
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {/* Selected files */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-white/40 uppercase tracking-wide">
                    Selected ({files.length})
                  </p>
                  <div className="space-y-1.5">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={13} className="text-blue-400 flex-shrink-0" />
                          <span className="text-xs text-white/70 truncate">{file.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="ml-2 text-white/20 hover:text-red-400 transition-colors flex-shrink-0"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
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
                type="submit"
                disabled={files.length === 0 || uploading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-blue-500/15"
              >
                {uploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <span>Upload {files.length > 0 ? `(${files.length})` : ""}</span>
                )}
              </button>
            </form>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
