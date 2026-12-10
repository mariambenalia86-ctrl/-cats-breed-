import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { ImagePlus, Upload } from "lucide-react";

import { validateImageFile } from "@/lib/cat-api";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  onSelect: (file: File) => void;
  onError: (message: string) => void;
}

export function ImageUpload({ onSelect, onError }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file: File | undefined) {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) onError(validationError);
    else onSelect(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div>
      <input
        ref={inputRef}
        id="cat-photo-upload"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleChange}
        aria-label="Choose a cat photo"
      />
      <label
        htmlFor="cat-photo-upload"
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          "group flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-secondary/45 px-6 py-10 text-center transition-all hover:border-primary/60 hover:bg-secondary/70 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          isDragging && "border-primary bg-secondary shadow-soft",
        )}
      >
        <span className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-card text-primary shadow-soft transition-transform group-hover:-translate-y-1">
          <ImagePlus className="size-7" strokeWidth={1.7} />
        </span>
        <span className="text-base font-semibold text-foreground">Drop your cat's photo here</span>
        <span className="mt-2 text-sm text-muted-foreground">or click to browse your device</span>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-soft">
          <Upload className="size-3.5" /> JPG, PNG or WebP · Max 10 MB
        </span>
      </label>
    </div>
  );
}
