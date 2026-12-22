import { randomInt } from "node:crypto";

// ADR-025. 공유 주소(/p/{slug})의 무작위 글자. 62^10(약 59비트)이라 추측으로 찾을 수 없다
export const SLUG_LENGTH = 10;
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const SLUG_PATTERN = /^[A-Za-z0-9]{10}$/;

export function createSlug(): string {
  return Array.from(
    { length: SLUG_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
}

export function isSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}
