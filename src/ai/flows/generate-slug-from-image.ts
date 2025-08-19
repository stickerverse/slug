'use server';

/**
 * @fileOverview Generates an SEO-friendly slug from an image using GenAI.
 *
 * - generateSlugFromImage - A function that handles the slug generation process.
 * - GenerateSlugFromImageInput - The input type for the generateSlugFromImage function.
 * - GenerateSlugFromImageOutput - The return type for the generateSlugFromImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSlugFromImageInputSchema = z.object({
  imageSource: z.string().describe(
    "The source of the image, either a URL or a data URI (must include a MIME type and use Base64 encoding). Expected format for data URI: 'data:<mimetype>;base64,<encoded_data>'."
  ),
  maxWords: z.number().optional().default(5).describe('The maximum number of words to include in the generated slug.'),
});
export type GenerateSlugFromImageInput = z.infer<typeof GenerateSlugFromImageInputSchema>;

const GenerateSlugFromImageOutputSchema = z.object({
  slug: z.string().describe('The generated SEO-friendly slug.'),
});
export type GenerateSlugFromImageOutput = z.infer<typeof GenerateSlugFromImageOutputSchema>;

export async function generateSlugFromImage(input: GenerateSlugFromImageInput): Promise<GenerateSlugFromImageOutput> {
  return generateSlugFromImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSlugFromImagePrompt',
  input: {schema: GenerateSlugFromImageInputSchema},
  output: {schema: GenerateSlugFromImageOutputSchema},
  prompt: `You are an SEO expert. Your task is to generate an SEO-friendly slug based on the provided image.

Instructions:
1.  Analyze the image content.
2.  Create a descriptive slug using relevant keywords.
3.  The slug must be no more than {{maxWords}} words long.
4.  The output must be only the slug and nothing else.

Image to analyze:
{{media url=imageSource}}
`,
});

const generateSlugFromImageFlow = ai.defineFlow(
  {
    name: 'generateSlugFromImageFlow',
    inputSchema: GenerateSlugFromImageInputSchema,
    outputSchema: GenerateSlugFromImageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
