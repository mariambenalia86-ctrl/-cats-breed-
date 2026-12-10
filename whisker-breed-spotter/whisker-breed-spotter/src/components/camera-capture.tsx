import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, LoaderCircle, ScanLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { detectCats, type CatDetection } from "@/lib/cat-api";

interface CameraCaptureProps {
  onCapture: (file: File) => void;
  onError: (message: string) => void;
}

type CameraStatus = "idle" | "starting" | "active";

const DETECT_INTERVAL_MS = 0;  // send the next frame as soon as the last reply arrives
const FRAME_WIDTH = 480;       // smaller frames upload and process faster

const MIN_CONFIDENCE = 0.5;    // same threshold as your standalone script
const HISTORY_SIZE = 3;        // look at the last 3 frames
const MIN_VOTES = 2;           // breed must win 2 of those 3

export function CameraCapture({ onCapture, onError }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const historyRef = useRef<(CatDetection | null)[]>([]);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [detections, setDetections] = useState<CatDetection[]>([]);
  const [aspect, setAspect] = useState("4 / 3");

  function stopStream() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    activeRef.current = false;
    historyRef.current = [];
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setDetections([]);
  }

  useEffect(() => {
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stabilize(found: CatDetection[]): CatDetection[] {
    const best =
      found
        .filter((d) => d.confidence >= MIN_CONFIDENCE)
        .sort((a, b) => b.confidence - a.confidence)[0] ?? null;

    historyRef.current = [...historyRef.current, best].slice(-HISTORY_SIZE);

    const votes = new Map<string, number>();
    historyRef.current.forEach((d) => {
      if (d) votes.set(d.breed, (votes.get(d.breed) ?? 0) + 1);
    });
    const top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < MIN_VOTES) return [];

    const latest = [...historyRef.current]
      .reverse()
      .find((d): d is CatDetection => d?.breed === top[0]);
    return latest ? [latest] : [];
  }

  function scheduleDetection(delay = DETECT_INTERVAL_MS) {
    timerRef.current = window.setTimeout(runDetection, delay);
  }

  async function runDetection() {
    timerRef.current = null;
    const video = videoRef.current;
    if (!activeRef.current || !video || video.videoWidth === 0) {
      if (activeRef.current) scheduleDetection();
      return;
    }

    const width = Math.min(FRAME_WIDTH, video.videoWidth);
    const height = Math.round(video.videoHeight * (width / video.videoWidth));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.7),
    );

    if (blob && activeRef.current) {
      try {
        const found = await detectCats(blob);
        if (activeRef.current) setDetections(stabilize(found));
      } catch {
        if (activeRef.current) setDetections([]);
      }
    }

    if (activeRef.current) scheduleDetection();
  }

  async function startCamera() {
    onError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      onError("This browser doesn't support camera capture. Please upload a photo instead.");
      return;
    }

    setStatus("starting");
    stopStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
        if (video.videoWidth && video.videoHeight) {
          setAspect(`${video.videoWidth} / ${video.videoHeight}`);
        }
      }
      activeRef.current = true;
      setStatus("active");
      scheduleDetection(0);
    } catch (error) {
      stopStream();
      setStatus("idle");
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        onError("Camera access was denied. Allow camera access in your browser or upload a photo instead.");
      } else {
        onError("We couldn't open your camera. Please try again or upload a photo instead.");
      }
    }
  }

  function stopCamera() {
    stopStream();
    setStatus("idle");
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      onError("The camera is still getting ready. Please wait a moment and try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          onError("We couldn't capture this frame. Please try again.");
          return;
        }
        const file = new File([blob], `cat-camera-${Date.now()}.jpg`, { type: "image/jpeg" });
        stopCamera();
        onCapture(file);
      },
      "image/jpeg",
      0.92,
    );
  }

  const label = (d: CatDetection) =>
    `${d.breed.replace(/_/g, " ")} ${(d.confidence * 100).toFixed(1)}%`;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-secondary/35">
      <div className="relative bg-secondary" style={{ aspectRatio: aspect }}>
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="Live camera preview"
          className={status === "active" ? "size-full object-contain" : "hidden"}
        />

        {status !== "active" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-card text-primary shadow-soft">
              <Camera className="size-7" strokeWidth={1.7} />
            </span>
            <p className="font-semibold text-foreground">Use your camera</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
              Your browser will ask for permission. Nothing is captured until you press the button.
            </p>
          </div>
        )}

        {status === "active" &&
          detections.map((d, i) => {
            const [x1, y1, x2, y2] = d.box;
            return (
              <div
                key={i}
                className="pointer-events-none absolute border-2 border-green-400"
                style={{
                  left: `${x1 * 100}%`,
                  top: `${y1 * 100}%`,
                  width: `${(x2 - x1) * 100}%`,
                  height: `${(y2 - y1) * 100}%`,
                }}
              >
                <span className="absolute -top-7 left-0 whitespace-nowrap rounded bg-green-500 px-2 py-0.5 text-xs font-semibold text-white">
                  {label(d)}
                </span>
              </div>
            );
          })}

        {status === "active" && detections.length === 0 && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-card/90 px-4 py-1 text-sm text-muted-foreground shadow-soft">
            Looking for a cat…
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-border bg-card p-4">
        {status === "active" ? (
          <>
            <Button type="button" onClick={capturePhoto} className="rounded-full px-6">
              <ScanLine /> Capture photo
            </Button>
            <Button type="button" variant="ghost" onClick={stopCamera} className="rounded-full">
              <CameraOff /> Stop camera
            </Button>
          </>
        ) : (
          <Button
            type="button"
            onClick={startCamera}
            disabled={status === "starting"}
            className="rounded-full px-6"
          >
            {status === "starting" ? <LoaderCircle className="animate-spin" /> : <Camera />}
            {status === "starting" ? "Opening camera…" : "Enable camera"}
          </Button>
        )}
      </div>
    </div>
  );
}