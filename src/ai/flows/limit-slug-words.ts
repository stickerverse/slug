'use server';

/**
 * @fileOverview Limits the number of words in a generated slug using GenAI to select the most relevant words for SEO.
 *
 * - limitSlugWords - A function that limits the number of words in a generated slug.
 * - LimitSlugWordsInput - The input type for the limitSlugWords function.
 * - LimitSlugWordsOutput - The return type for the limitSlugWords function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const LimitSlugWordsInputSchema = z.object({
  slug: z
    .string()
    .describe('The slug to limit the number of words in.'),
  maxWords: z
    .number()
    .int()
    .min(1)
    .describe('The maximum number of words to include in the slug.'),
});
export type LimitSlugWordsInput = z.infer<typeof LimitSlugWordsInputSchema>;

const LimitSlugWordsOutputSchema = z.object({
  limitedSlug: z
    .string()
    .describe(
      'The slug with the number of words limited to the specified maximum.'
    ),
});
export type LimitSlugWordsOutput = z.infer<typeof LimitSlugWordsOutputSchema>;

export async function limitSlugWords(input: LimitSlugWordsInput): Promise<LimitSlugWordsOutput> {
  return limitSlugWordsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'limitSlugWordsPrompt',
  input: {schema: LimitSlugWordsInputSchema},
  output: {schema: LimitSlugWordsOutputSchema},
  prompt: `You are an expert in SEO and content optimization.

You will be provided with a slug and a maximum number of words.
Your task is to shorten the slug to the specified maximum number of words,
while retaining the most important and SEO-relevant keywords.

Original Slug: {{{slug}}}
Maximum Words: {{{maxWords}}}

Please provide the shortened slug.
Ensure that the shortened slug is still readable and makes sense.

Shortened Slug:`,
});

const limitSlugWordsFlow = ai.defineFlow(
  {
    name: 'limitSlugWordsFlow',
    inputSchema: LimitSlugWordsInputSchema,
    outputSchema: LimitSlugWordsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return {limitedSlug: output!.output!};
  }
);
