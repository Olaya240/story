import React, { useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Upload, X, FileText, Image, Film, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { uploadService } from "@/services/featureService";
import { toast } from "sonner";

type FileType = "Image" | "PDF" | "Video" | "Document";
interface UploadedFile {
  id?: string;
  name: string;
  size: number;
  type: FileType;
  url?: string;
  progress: number;
  status: "uploading" | "done" | "error";
  preview?: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getIcon(type: FileType) {
  if (type === "Image") return <Image className="w-5 h-5 text-indigo-500" />;
  if (type === "Video") return <Film className="w-5 h-5 text-rose-500" />;
  return <FileText className="w-5 h-5 text-amber-500" />;
}

interface FileUploadModalProps {
  onClose: () => void;
  onUploaded?: (result: any) => void;
  accept?: string;
  title?: string;
}

export default function FileUploadModal({
  onClose,
  onUploaded,
  accept = "image/*,application/pdf,video/*",
  title = "Upload File"
}: FileUploadModalProps) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (rawFiles: FileList | File[]) => {
    const arr = Array.from(rawFiles);
    const newEntries: UploadedFile[] = arr.map(f => {
      let type: FileType = "Document";
      if (f.type.startsWith("image/")) type = "Image";
      else if (f.type === "application/pdf") type = "PDF";
      else if (f.type.startsWith("video/")) type = "Video";
      const preview = type === "Image" ? URL.createObjectURL(f) : undefined;
      return { name: f.name, size: f.size, type, progress: 0, status: "uploading", preview };
    });

    setFiles(prev => [...prev, ...newEntries]);

    // Upload each file
    for (let i = 0; i < arr.length; i++) {
      const idx = files.length + i;
      try {
        const result = await uploadService.upload(arr[i]!, pct => {
          setFiles(prev => prev.map((f, j) => j === idx ? { ...f, progress: pct } : f));
        });
        setFiles(prev => prev.map((f, j) =>
          j === idx ? { ...f, status: "done", url: result.fileUrl, id: result.id, progress: 100 } : f
        ));
        onUploaded?.(result);
        toast.success(`${arr[i]!.name} uploaded successfully`);
      } catch {
        setFiles(prev => prev.map((f, j) => j === idx ? { ...f, status: "error" } : f));
        toast.error(`Failed to upload ${arr[i]!.name}`);
      }
    }
  }, [files.length, onUploaded]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
  }, [processFiles]);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
      <div className="bg-white dark:bg-[#24231f] rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-transparent dark:border-white/[0.10]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-white/[0.10]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FAF8F0] flex items-center justify-center">
              <Upload className="w-5 h-5 text-[#C9A227]" />
            </div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08] text-gray-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              isDragging ? "border-[#C9A227] bg-[#FAF8F0]" : "border-gray-200 hover:border-[#C9A227] hover:bg-gray-50"
            }`}
          >
            <Upload className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-700">Drop files here or <span className="text-[#C9A227]">browse</span></p>
            <p className="text-xs text-gray-400 mt-1">Images · PDFs · Videos · Documents up to 100 MB</p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={accept}
              className="hidden"
              onChange={e => e.target.files && processFiles(e.target.files)}
            />
          </div>

          {/* File list */}
          {files.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {files.map((f, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  {f.preview ? (
                    <img src={f.preview} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-100 shrink-0">
                      {getIcon(f.type)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{f.name}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{formatBytes(f.size)}</p>
                    {f.status === "uploading" && (
                      <div className="mt-1.5 h-1 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#C9A227] rounded-full transition-all duration-300"
                          style={{ width: `${f.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="shrink-0">
                    {f.status === "uploading" && <Loader2 className="w-4 h-4 text-[#C9A227] animate-spin" />}
                    {f.status === "done" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    {f.status === "error" && <AlertCircle className="w-4 h-4 text-rose-500" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors">
            Close
          </button>
          {files.some(f => f.status === "done") && (
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
