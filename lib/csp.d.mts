/** The policy with a nonce added to script-src (unchanged without a script-src, or if it already has a nonce). */
export function policyWithNonce(policy: string, value?: string): string;
/** A copy of an HTML response whose Content-Security-Policy has a fresh random nonce in script-src. Other responses are returned as they are. */
export function withScriptNonce(response: Response): Response;
