import { BadgeCheck, Info } from "lucide-react";

import type { CatPrediction } from "@/lib/cat-api";

interface PredictionResultProps {
  prediction: CatPrediction;
}

export function PredictionResult({ prediction }: PredictionResultProps) {
  const confidenceLabel = Number.isInteger(prediction.confidence)
    ? prediction.confidence.toFixed(0)
    : prediction.confidence.toFixed(1);

  return (
    <section aria-live="polite" aria-label="Breed prediction" className="rounded-2xl bg-secondary/60 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
          <BadgeCheck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Best match</p>
          <h3 className="mt-1 break-words font-display text-3xl capitalize text-foreground">{prediction.breed}</h3>
        </div>
      </div>
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
          <span className="font-medium text-muted-foreground">Confidence</span>
          <span className="font-bold text-primary">{confidenceLabel}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Prediction confidence"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={prediction.confidence}
          className="h-2 overflow-hidden rounded-full bg-card"
        >
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${prediction.confidence}%` }} />
        </div>
      </div>
      {prediction.confidence < 60 && (
        <p className="mt-5 flex gap-2 text-sm leading-6 text-muted-foreground">
          <Info className="mt-1 size-4 shrink-0" />
          The model isn't very confident. A sharper, well-lit photo may give a better result.
        </p>
      )}
    </section>
  );
}
