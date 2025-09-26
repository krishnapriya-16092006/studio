'use server';

/**
 * @fileOverview A flow for suggesting high-yield interest rates based on user input.
 *
 * - suggestInterestRates - A function that suggests interest rates based on the principal amount and FD term.
 * - InterestRateSuggestionsInput - The input type for the suggestInterestRates function.
 * - InterestRateSuggestionsOutput - The return type for the suggestInterestRates function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InterestRateSuggestionsInputSchema = z.object({
  principal: z
    .number()
    .describe('The principal amount for the fixed deposit.'),
  fdTerm: z
    .number()
    .describe('The fixed deposit term in months.'),
});

export type InterestRateSuggestionsInput = z.infer<
  typeof InterestRateSuggestionsInputSchema
>;

const InterestRateSuggestionsOutputSchema = z.object({
  suggestions: z
    .string()
    .describe(
      'A list of suggested high-yield interest rates from various banks or credit unions based on the principal amount and FD term.'
    ),
});

export type InterestRateSuggestionsOutput = z.infer<
  typeof InterestRateSuggestionsOutputSchema
>;

export async function suggestInterestRates(
  input: InterestRateSuggestionsInput
): Promise<InterestRateSuggestionsOutput> {
  return suggestInterestRatesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'interestRateSuggestionsPrompt',
  input: {schema: InterestRateSuggestionsInputSchema},
  output: {schema: InterestRateSuggestionsOutputSchema},
  prompt: `You are an expert financial advisor specializing in fixed deposit (FD) investments. Based on the user's principal amount and FD term, suggest current high-yield interest rates from various banks or credit unions.

Principal Amount: {{{principal}}}
FD Term (months): {{{fdTerm}}}

Suggestions:`, // Keep prompt concise
});

const suggestInterestRatesFlow = ai.defineFlow(
  {
    name: 'suggestInterestRatesFlow',
    inputSchema: InterestRateSuggestionsInputSchema,
    outputSchema: InterestRateSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
