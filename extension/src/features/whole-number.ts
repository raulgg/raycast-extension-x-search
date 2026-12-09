const WHOLE_NUMBER = /^\d+$/;

export function parseWholeNumberDigits(text: string): string | null {
  if (!WHOLE_NUMBER.test(text)) return null;
  return text.replace(/^0+(?=\d)/, "");
}
