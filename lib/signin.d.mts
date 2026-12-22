export interface SignedInUser {
  accountId: string;
  name: string;
  email: string;
  /** A leader: sections in OSM, Microsoft 365, or marked by an administrator. Nobody's age is known. */
  isLeader?: boolean;
  /** The same answer as isLeader, kept for older code. */
  isAdult: boolean;
  roles: string[];
  method: 'password' | 'passkey' | 'magic' | 'microsoft' | 'osm';
  authTime: number;
  passwordAt: number | null;
}
/** The AUTH service binding: the sign-in service's AuthService. */
export interface AuthBinding {
  exchange(request: { code: string; verifier: string; redirectUri: string }): Promise<{ token: string; user: SignedInUser } | null>;
  session(token: string): Promise<SignedInUser | null>;
  signOut(token: string): Promise<void>;
}
export interface SignInEnv { AUTH: unknown; AUTH_ORIGIN?: string }
export interface Needs { leader?: boolean; /** old name for leader */ adult?: boolean; admin?: boolean; role?: string; recentPassword?: true | number }
export function signIn(options: { clientId: string; leadersOnly?: boolean; /** old name for leadersOnly */ adultsOnly?: boolean; passwordHours?: number }): {
  handle(request: Request, env: SignInEnv): Promise<Response | null>;
  required(request: Request, env: SignInEnv, needs?: Needs): Promise<{ user: SignedInUser; response?: undefined } | { response: Response; user?: undefined }>;
  signInPath(next?: string, options?: { password?: boolean }): string;
  isAdmin(user: SignedInUser | null): boolean;
};
export const RECENT_MINUTES: number;
export function localPath(value: unknown): string;
export function sameOrigin(request: Request): boolean;
export function isAdmin(user: SignedInUser | null): boolean;
