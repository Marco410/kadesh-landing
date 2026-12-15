// A link ends before «, » or a space (Google Maps URLs carry commas inside: «@19.7,-101.1,17z»).
const URL_PATTERN = /(?:\b(?:https?:\/\/|www\.)|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gl|com|mx|net|org|ly|app)\/)\S*?(?=,?(?:\s|$))/gi;

/**
 * Removes links from a place text. People paste the Google Maps link in the address and it ended
 * up in the title, the slug and the Facebook card: «Perdido en https://maps.app.goo.gl/…».
 * Same rule as `stripUrls` in kadesh-back (`utils/pet/animalReport.ts`).
 */
export function stripUrls(text: string | null | undefined): string {
  return (text ?? '')
    .replace(URL_PATTERN, ' ')
    .split(',')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');
}
