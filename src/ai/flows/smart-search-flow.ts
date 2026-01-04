
'use server';
/**
 * @fileOverview A smart search flow for the marketplace.
 *
 * - smartSearch - A function that handles parsing a natural language search query.
 */

import { ai } from '@/ai/genkit';
import { SmartSearchInputSchema, SmartSearchOutputSchema, type SmartSearchInput, type SmartSearchOutput } from '@/lib/types';


export async function smartSearch(input: SmartSearchInput): Promise<SmartSearchOutput> {
  return smartSearchFlow(input);
}

const prompt = ai.definePrompt({
  name: 'smartSearchPrompt',
  input: { schema: SmartSearchInputSchema },
  output: { schema: SmartSearchOutputSchema },
  prompt: `You are a search query parsing expert for a local marketplace app called WindowMart.
Your task is to analyze the user's search query and extract structured information from it.

The user's query is: "{{prompt}}"

Extract the following information:
- The specific product name if mentioned.
- The general category of the product or shop.
- Any price qualifier like "cheap", "affordable" (map to 'cheap'), "expensive", "premium" (map to 'expensive'). Default to 'any'.
- Any location hint like "near me", "downtown", or a specific neighborhood.
- The original query.

Keep the extracted values concise and clean.

Examples:
- Query: "cheap electronics near me" -> { productName: "electronics", category: "Electronics", priceQualifier: "cheap", locationHint: "near me", originalQuery: "..." }
- Query: "organic coffee beans" -> { productName: "organic coffee beans", category: "Groceries", priceQualifier: "any", originalQuery: "..." }
- Query: "dresses in Osu" -> { category: "Apparel", locationHint: "Osu", originalQuery: "..." }
`,
});

const smartSearchFlow = ai.defineFlow(
  {
    name: 'smartSearchFlow',
    inputSchema: SmartSearchInputSchema,
    outputSchema: SmartSearchOutputSchema,
  },
  async (query) => {
    const { output } = await prompt(query);
    if (!output) {
      // Fallback for safety, though the model should always return something
      return { originalQuery: query, priceQualifier: 'any' };
    }
    // Return the original query along with the parsed output
    return { ...output, originalQuery: query };
  }
);
