const QUOTE_URL = "https://dummyjson.com/quotes/random";
const MAX_QUOTE_LENGTH = 140;
const MAX_ATTEMPTS = 6;

const tidy = (value) => value.trim().replace(/\s*[—–]\s*/g, ", ");

export async function fetchQuote() {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const response = await fetch(QUOTE_URL, { headers: { "User-Agent": "profile-cards" } });
    if (!response.ok) throw new Error(`Quote API ${response.status}`);
    const { quote, author } = await response.json();
    if (typeof quote !== "string" || typeof author !== "string") throw new Error("Quote API returned an unexpected shape");
    if (quote.length <= MAX_QUOTE_LENGTH) return { text: tidy(quote), author: tidy(author) };
  }
  throw new Error(`No quote under ${MAX_QUOTE_LENGTH} characters after ${MAX_ATTEMPTS} tries`);
}
