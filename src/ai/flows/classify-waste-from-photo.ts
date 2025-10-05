'use server';
/**
 * @fileOverview An AI agent for classifying waste from a photo and prompting the user for bin color selection.
 *
 * - classifyWasteFromPhoto - A function that handles waste classification and bin color prompting.
 * - ClassifyWasteFromPhotoInput - The input type for the classifyWasteFromPhoto function.
 * - ClassifyWasteFromPhotoOutput - The return type for the classifyWasteFromPhoto function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ClassifyWasteFromPhotoInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of waste, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  selectedColor: z
    .string()
    .describe('The bin color selected by the user.'),
});
export type ClassifyWasteFromPhotoInput = z.infer<typeof ClassifyWasteFromPhotoInputSchema>;

const ClassifyWasteFromPhotoOutputSchema = z.object({
  correctBin: z
    .string()
    .describe("The correct bin color ('red', 'blue', 'green') or 'invalid' if the image is not waste."),
});
export type ClassifyWasteFromPhotoOutput = z.infer<typeof ClassifyWasteFromPhotoOutputSchema>;

export async function classifyWasteFromPhoto(
  input: ClassifyWasteFromPhotoInput
): Promise<ClassifyWasteFromPhotoOutput> {
  return classifyWasteFromPhotoFlow(input);
}

const prompt = ai.definePrompt({
  name: 'classifyWasteFromPhotoPrompt',
  input: {schema: ClassifyWasteFromPhotoInputSchema},
  output: {schema: ClassifyWasteFromPhotoOutputSchema},
  prompt: `You are an AI assistant for a waste segregation app. The user has selected the {{selectedColor}} bin. Analyze the image of the waste item and determine if the selected bin is correct. If the image is irrelevant or does not contain waste, respond with 'invalid'. Otherwise, respond with one word: 'red', 'blue', or 'green'.

  Photo: {{media url=photoDataUri}}
  `,
});

const classifyWasteFromPhotoFlow = ai.defineFlow(
  {
    name: 'classifyWasteFromPhotoFlow',
    inputSchema: ClassifyWasteFromPhotoInputSchema,
    outputSchema: ClassifyWasteFromPhotoOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
