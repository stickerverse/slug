"use server";

import { generateSlugFromImage } from "@/ai/flows/generate-slug-from-image";

interface SingleActionResult {
  slug?: string;
  error?: string;
}

export async function generateSlugAction(params: {
  imageSource: string;
  maxWords: number;
}): Promise<SingleActionResult> {
  try {
    if (!params.imageSource) {
      return { error: "Image source is missing." };
    }
    const result = await generateSlugFromImage({
      imageSource: params.imageSource,
      maxWords: params.maxWords,
    });
    return { slug: result.slug };
  } catch (error) {
    console.error("Error generating slug from image:", error);
    return {
      error:
        "Failed to generate slug due to a server error. Please check the image source or try again later.",
    };
  }
}

// The bulk action is no longer the primary method and is removed to avoid confusion.
// All processing is now orchestrated on the client, calling the single `generateSlugAction`.
// This avoids server timeouts for large batches.
