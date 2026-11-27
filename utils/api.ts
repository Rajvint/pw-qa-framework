import { expect, type APIResponse } from '@playwright/test';
import { z } from 'zod';

/**
 * Asserts the status and validates the JSON body against a schema in one step, returning the
 * typed body. Failures include the response body, which is what you need when a CI run fails.
 */
export async function expectJson<S extends z.ZodType>(
  response: APIResponse,
  status: number,
  schema: S,
): Promise<z.infer<S>> {
  const text = await response.text();
  expect(response.status(), `${response.url()} -> ${text.slice(0, 500)}`).toBe(status);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Expected JSON from ${response.url()} but got: ${text.slice(0, 500)}`);
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new Error(
      `Response from ${response.url()} does not match schema:\n${z.prettifyError(result.error)}\n` +
        `Body: ${text.slice(0, 1000)}`,
    );
  }
  return result.data;
}
