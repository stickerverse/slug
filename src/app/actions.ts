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

interface BulkActionResult {
  slugs?: { fileName: string; slug: string }[];
  error?: string;
}

interface FileData {
  fileName: string;
  imageSource: string;
  maxWords: number;
}

export async function generateSlugsForImagesAction(params: {
  files: FileData[];
}): Promise<BulkActionResult> {
  try {
    if (!params.files || params.files.length === 0) {
      return { error: "No files provided." };
    }

    const slugPromises = params.files.map(async (file) => {
      const result = await generateSlugFromImage({
        imageSource: file.imageSource,
        maxWords: file.maxWords,
      });
      return {
        fileName: file.fileName,
        slug: result.slug,
      };
    });

    const slugs = await Promise.all(slugPromises);
    return { slugs };
    
  } catch (error) {
    console.error("Error generating slugs in bulk:", error);
    return {
      error:
        "Failed to generate slugs for one or more images. Please try again later.",
    };
  }
}
