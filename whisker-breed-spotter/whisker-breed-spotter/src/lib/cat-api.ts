export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const DEFAULT_API_URL = "https://cats-breed.onrender.com/";
const API_BASE_URL = (import.meta.env["VITE_CAT_API_URL"] || DEFAULT_API_URL).replace(/\/+$/, "");

export interface CatPrediction {
  breed: string;
  confidence: number;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function firstValue(record: UnknownRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return "Please choose a JPG, PNG, or WebP image.";
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return "That image is too large. Please choose one smaller than 10 MB.";
  }
  if (file.size === 0) {
    return "That image is empty. Please choose another photo.";
  }
  return null;
}

export function normalizePredictionResponse(payload: unknown): CatPrediction {
  const root = asRecord(payload);
  if (!root) throw new Error("The recognition service returned an unexpected response.");

  const nestedPrediction = asRecord(root["prediction"]);
  const predictions = Array.isArray(root["predictions"]) ? root["predictions"] : [];
  const firstPrediction = asRecord(predictions[0]);
  const candidate = { ...root, ...firstPrediction, ...nestedPrediction };

  const rawBreed = firstValue(candidate, ["breed", "class_name", "className", "label", "class"]);
  const predictionText = typeof root["prediction"] === "string" ? root["prediction"] : undefined;
  const breedValue = typeof rawBreed === "string" ? rawBreed : predictionText;
  const breed = breedValue?.trim().replace(/[_-]+/g, " ");

  if (!breed) throw new Error("The recognition service did not return a breed. Please try again.");

  const rawConfidence = firstValue(candidate, ["confidence", "score", "probability"]);
  const numericConfidence =
    typeof rawConfidence === "number"
      ? rawConfidence
      : typeof rawConfidence === "string"
        ? Number(rawConfidence)
        : Number.NaN;

  if (!Number.isFinite(numericConfidence)) {
    throw new Error("The recognition service did not return a confidence score.");
  }

  const confidence = numericConfidence >= 0 && numericConfidence <= 1
    ? numericConfidence * 100
    : numericConfidence;

  if (confidence < 0 || confidence > 100) {
    throw new Error("The recognition service returned an invalid confidence score.");
  }

  return { breed, confidence: Math.round(confidence * 10) / 10 };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function predictCatBreed(
  file: File,
  fetcher: typeof fetch = fetch,
): Promise<CatPrediction> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const body = new FormData();
  body.append("image", file);

  let response: Response;
  try {
    response = await fetcher(`${API_BASE_URL}/predict`, { method: "POST", body });
  } catch {
    throw new Error(
      "We couldn't reach the recognition service. Make sure the Python server is running, then try again.",
    );
  }

  const payload = await readJson(response);
  if (!response.ok) {
    const record = asRecord(payload);
    const detail = record ? firstValue(record, ["detail", "message", "error"]) : undefined;
    throw new Error(
      typeof detail === "string" && detail.trim()
        ? detail
        : "The photo could not be analyzed. Please try a clearer photo.",
    );
  }

  return normalizePredictionResponse(payload);
}
export interface CatDetection {
  box: [number, number, number, number];
  breed: string;
  confidence: number;
}

export async function detectCats(frame: Blob): Promise<CatDetection[]> {
  const body = new FormData();
  body.append("image", frame, "frame.jpg");

  const response = await fetch(`${API_BASE_URL}/detect`, { method: "POST", body });
  if (!response.ok) {
    throw new Error("Detection failed");
  }

  const payload = (await response.json()) as { detections: CatDetection[] };
  return payload.detections;
}
