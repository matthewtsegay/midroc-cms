"use client";

/**
 * Client-safe utilities for calculating and formatting reading time.
 * These functions are safe to use in Client Components.
 */

/** Estimate reading time in minutes based on word count (200 words per minute). */
export function calculateReadingTime(body: string): number {
  const wordsPerMinute = 200;
  const wordCount = body.trim().split(/\s+/).length;
  const minutes = Math.ceil(wordCount / wordsPerMinute);
  return Math.max(1, minutes);
}

/** Format reading time as a human-readable string. */
export function formatReadingTime(minutes: number): string {
  if (minutes < 1) return "< 1 min read";
  return `${minutes} min read`;
}