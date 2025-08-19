"use server";

import { generateSlugFromImage } from "@/ai/flows/generate-slug-from-image";

interface ActionResult {
  slug?: string;
  error?: string;
}

export async function generateSlugAction(params: {
  imageSource: string;
  maxWords: number;
}): Promise<ActionResult> {
  try {
    // Basic validation for image source to prevent empty requests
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
    // Provide a more user-friendly error message
    return {
      error:
        "Failed to generate slug due to a server error. Please check the image source or try again later.",
    };
  }
}
