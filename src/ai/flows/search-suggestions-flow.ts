
'use server';
/**
 * @fileOverview A search suggestions flow for the marketplace.
 *
 * - getSearchSuggestions - A function that returns search suggestions based on a partial query.
 */

import { ai } from '@/ai/genkit';
import { SearchSuggestionsInputSchema, SearchSuggestionsOutputSchema, type SearchSuggestionsInput, type SearchSuggestionsOutput } from '@/lib/types';


export async function getSearchSuggestions(input: SearchSuggestionsInput): Promise<SearchSuggestionsOutput> {
  return searchSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'searchSuggestionsPrompt',
  input: { schema: SearchSuggestionsInputSchema },
  output: { schema: SearchSuggestionsOutputSchema },
  prompt: `You are a search suggestion assistant for a local marketplace app called WindowMart.
Given a user's partial search query, provide a list of 3-4 relevant and concise search suggestions.
Focus on suggesting products, categories, or searches with location or price qualifiers.

The user's partial query is: "{{prompt}}"

Examples:
- Partial Query: "cof" -> Suggestions: ["coffee beans", "coffee shops near me", "cheap coffee grinders"]
- Partial Query: "phon" -> Suggestions: ["iphones", "phone repair", "samsung phones", "electronics"]
- Partial Query: "dresses" -> Suggestions: ["dresses for sale", "dresses in Osu", "wedding dresses"]

Return only the list of suggestions.
`,
});

const searchSuggestionsFlow = ai.defineFlow(
  {
    name: 'searchSuggestionsFlow',
    inputSchema: SearchSuggestionsInputSchema,
    outputSchema: SearchSuggestionsOutputSchema,
  },
  async (query) => {
    const { output } = await prompt(query);
    if (!output) {
      return { suggestions: [] };
    }
    return output;
  }
);
