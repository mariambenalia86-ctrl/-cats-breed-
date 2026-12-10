import { describe, expect, it, vi } from "vitest";

import {
  MAX_IMAGE_SIZE,
  normalizePredictionResponse,
  predictCatBreed,
  validateImageFile,
} from "@/lib/cat-api";

function imageFile(name = "cat.jpg", size = 128): File {
  return new File([new Uint8Array(size)], name, { type: "image/jpeg" });
}

describe("image validation", () => {
  it("accepts a non-empty JPG image of 10 MB or less", () => {
    expect(validateImageFile(imageFile())).toBeNull();
  });

  it("rejects files that are not JPG, PNG, or WebP images", () => {
    const file = new File(["hello"], "cat.txt", { type: "text/plain" });
    expect(validateImageFile(file)).toBe("Please choose a JPG, PNG, or WebP image.");
  });

  it("rejects an image larger than 10 MB", () => {
    expect(validateImageFile(imageFile("large.jpg", MAX_IMAGE_SIZE + 1))).toBe(
      "That image is too large. Please choose one smaller than 10 MB.",
    );
  });

  it("rejects an empty image", () => {
    expect(validateImageFile(imageFile("empty.jpg", 0))).toBe(
      "That image is empty. Please choose another photo.",
    );
  });
});

describe("prediction responses", () => {
  it("turns a fractional confidence into a percentage", () => {
    expect(normalizePredictionResponse({ breed: "siamese_cat", confidence: 0.94 })).toEqual({
      breed: "siamese cat",
      confidence: 94,
    });
  });

  it("keeps an existing percentage and supports common response field names", () => {
    expect(normalizePredictionResponse({ class_name: "Maine Coon", score: 87.25 })).toEqual({
      breed: "Maine Coon",
      confidence: 87.3,
    });
  });

  it("rejects a response without a breed instead of inventing one", () => {
    expect(() => normalizePredictionResponse({ confidence: 0.8 })).toThrow(
      "The recognition service did not return a breed. Please try again.",
    );
  });
});

describe("Python API request", () => {
  it("posts the image as multipart form data to /predict", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ breed: "British Shorthair", confidence: 0.91 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const file = imageFile();

    await expect(predictCatBreed(file, fetchMock as typeof fetch)).resolves.toEqual({
      breed: "British Shorthair",
      confidence: 91,
    });

    const call = fetchMock.mock.calls[0];
    expect(call?.[0].toString()).toMatch(/\/predict$/);
    expect(call?.[1]?.method).toBe("POST");
    const body = call?.[1]?.body;
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("image")).toBe(file);
  });
});
