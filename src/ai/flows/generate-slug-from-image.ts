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
  prompt: `You are an SEO expert. Generate an SEO-friendly slug that describes the content of the image provided.

  The slug should be concise and use relevant keywords.
  The slug must be no more than {{maxWords}} words long.

  Analyze the following image to generate the slug:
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
