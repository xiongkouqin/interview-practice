"use client";

import { useState, useCallback } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onUpload: (file: File) => Promise<void>;
  disabled?: boolean;
}

export function UploadZone({ onUpload, disabled }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;

      const file = e.dataTransfer.files[0];
      if (file && (file.name.endsWith(".mhtml") || file.name.endsWith(".mht"))) {
        onUpload(file);
      }
    },
    [onUpload, disabled]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onUpload(file);
      }
    },
    [onUpload]
  );

  return (
    <label
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={cn(
        "flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200",
        isDragging
          ? "border-primary bg-primary/5 scale-[1.02]"
          : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <UploadCloud
          className={cn(
            "w-12 h-12 transition-colors",
            isDragging ? "text-primary" : "text-muted-foreground"
          )}
        />
        <div>
          <p className="text-lg font-medium">
            拖拽 .mhtml 文件到此处
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            或点击选择文件（支持浏览器保存的网页文件）
          </p>
        </div>
      </div>
      <input
        type="file"
        accept=".mhtml,.mht"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
      />
    </label>
  );
}
