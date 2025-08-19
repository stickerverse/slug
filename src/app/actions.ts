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

// Function to process a single slug generation and handle potential errors
async function processSingleFile(file: FileData): Promise<{ fileName: string; slug: string } | null> {
  try {
    const result = await generateSlugFromImage({
      imageSource: file.imageSource,
      maxWords: file.maxWords,
    });
    return {
      fileName: file.fileName,
      slug: result.slug,
    };
  } catch (error) {
    console.error(`Error generating slug for ${file.fileName}:`, error);
    // Return null or a specific error format if one file fails, so Promise.allSettled can be used
    return null;
  }
}

export async function generateSlugsForImagesAction(params: {
  files: FileData[];
}): Promise<BulkActionResult> {
  try {
    if (!params.files || params.files.length === 0) {
      return { error: "No files provided." };
    }

    const CONCURRENCY_LIMIT = 5;
    const results: { fileName: string; slug: string }[] = [];
    const filesToProcess = [...params.files];

    // Process files in concurrent batches
    while (filesToProcess.length > 0) {
      const batch = filesToProcess.splice(0, CONCURRENCY_LIMIT);
      const batchPromises = batch.map(processSingleFile);
      const batchResults = await Promise.all(batchPromises);

      for (const result of batchResults) {
        if (result) {
          results.push(result);
        }
      }
    }
    
    if (results.length === 0 && params.files.length > 0) {
       return {
          slugs: [],
          error: "Failed to generate slugs for all images. This could be due to a temporary issue with the AI service or invalid image files."
       }
    }

    return { slugs: results.sort((a, b) => a.fileName.localeCompare(b.fileName)) };
    
  } catch (error) {
    console.error("Error generating slugs in bulk:", error);
    return {
      slugs: [],
      error:
        "An unexpected error occurred while generating slugs. Please try again later.",
    };
  }
}
