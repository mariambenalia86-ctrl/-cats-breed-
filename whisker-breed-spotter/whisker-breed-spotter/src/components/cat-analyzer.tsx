import { useEffect, useState } from "react";
import { AlertCircle, Camera, ImagePlus, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";

import { CameraCapture } from "@/components/camera-capture";
import { ImageUpload } from "@/components/image-upload";
import { PredictionResult } from "@/components/prediction-result";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { predictCatBreed, type CatPrediction } from "@/lib/cat-api";

type InputMode = "upload" | "camera";

export function CatAnalyzer() {
  const [mode, setMode] = useState<InputMode>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<CatPrediction | null>(null);
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectFile(selectedFile: File) {
    setFile(selectedFile);
    setPrediction(null);
    setError("");
  }

  function reset() {
    setFile(null);
    setPrediction(null);
    setError("");
    setIsPending(false);
  }

  function changeMode(value: string) {
    setMode(value as InputMode);
    reset();
  }

  async function analyze() {
    if (!file || isPending) return;
    setIsPending(true);
    setError("");
    setPrediction(null);
    try {
      setPrediction(await predictCatBreed(file));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div id="identifier" className="scroll-mt-6 rounded-[1.75rem] border border-card/80 bg-card p-3 shadow-card sm:p-4">
      <div className="rounded-[1.35rem] border border-border/80 bg-background/60 p-4 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Cat identifier</p>
            <h2 className="mt-1 font-display text-2xl text-foreground">Who's that cat? 🐾</h2>
          </div>
          <span className="hidden size-11 items-center justify-center rounded-full bg-secondary text-primary sm:flex">
            <Sparkles className="size-5" />
          </span>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm leading-6 text-destructive">
            <AlertCircle className="mt-1 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {previewUrl && file ? (
          <div>
            <div className="relative overflow-hidden rounded-2xl bg-secondary">
              <img src={previewUrl} alt="Selected cat" className="aspect-[4/3] w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-soft">
                {mode === "camera" ? "Camera photo" : "Uploaded photo"}
              </span>
            </div>
            <p className="mt-3 truncate text-xs text-muted-foreground">{file.name}</p>

            {prediction && <div className="mt-5"><PredictionResult prediction={prediction} /></div>}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              {!prediction && (
                <Button type="button" onClick={analyze} disabled={isPending} className="h-12 flex-1 rounded-full text-sm font-semibold">
                  {isPending ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
                  {isPending ? "Identifying your cat…" : "Identify the Breed"}
                </Button>
              )}
              <Button type="button" variant="outline" onClick={reset} disabled={isPending} className="h-12 rounded-full px-6">
                <RotateCcw /> {prediction ? "Try Another Image" : "Choose another photo"}
              </Button>
            </div>
          </div>
        ) : (
          <Tabs value={mode} onValueChange={changeMode}>
            <TabsList className="grid h-12 w-full grid-cols-2 rounded-full bg-secondary p-1">
              <TabsTrigger value="upload" className="h-10 gap-2 rounded-full data-[state=active]:shadow-soft">
                <ImagePlus /> Upload photo
              </TabsTrigger>
              <TabsTrigger value="camera" className="h-10 gap-2 rounded-full data-[state=active]:shadow-soft">
                <Camera /> Use camera
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upload" className="mt-5">
              <ImageUpload onSelect={selectFile} onError={setError} />
            </TabsContent>
            <TabsContent value="camera" className="mt-5">
              <CameraCapture onCapture={selectFile} onError={setError} />
            </TabsContent>
          </Tabs>
        )}

        <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
          Your photo is sent for analysis only when you choose “Identify the Breed”.
        </p>
      </div>
    </div>
  );
}
