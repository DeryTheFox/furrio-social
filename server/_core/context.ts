import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import { getOrLinkAuth0User } from "../db";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

let auth0Jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export function getAuth0IdentityClaims(
  accessClaims: Record<string, unknown>,
  identityClaims?: Record<string, unknown>,
) {
  const accessSubject = typeof accessClaims.sub === "string" ? accessClaims.sub : null;
  const idTokenSubject = typeof identityClaims?.sub === "string" ? identityClaims.sub : null;
  if (accessSubject && idTokenSubject && accessSubject !== idTokenSubject) return null;
  const claims = identityClaims ?? accessClaims;
  const subject = idTokenSubject ?? accessSubject;
  if (!subject) return null;
  return {
    subject,
    name: typeof claims.name === "string" ? claims.name : null,
    email: typeof claims.email === "string" ? claims.email : null,
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
  };
}

async function authenticateAuth0Request(req: CreateExpressContextOptions["req"]): Promise<User | null> {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  const domain = process.env.VITE_AUTH0_DOMAIN;
  const clientId = process.env.VITE_AUTH0_CLIENT_ID;
  if (!token || !domain || !clientId) return null;

  try {
    const issuer = `https://${domain}/`;
    auth0Jwks ??= createRemoteJWKSet(new URL(`${issuer}.well-known/jwks.json`));
    const accessResult = await jwtVerify(token, auth0Jwks, { issuer, audience: clientId });
    const rawIdentity = req.headers["x-furrio-identity"];
    const identityToken = typeof rawIdentity === "string" ? rawIdentity : null;
    let idTokenClaims: Record<string, unknown> | undefined;
    if (identityToken) {
      const identityResult = await jwtVerify(identityToken, auth0Jwks, { issuer, audience: clientId });
      if (identityResult.payload.sub !== accessResult.payload.sub) return null;
      idTokenClaims = identityResult.payload as Record<string, unknown>;
    }
    const identity = getAuth0IdentityClaims(
      accessResult.payload as Record<string, unknown>,
      idTokenClaims,
    );
    if (!identity) return null;
    // Auth0 database credentials identify with `auth0|...`. Those new accounts
    // must verify their email before accessing protected community actions;
    // subsequent verified sessions do not trigger a new verification flow.
    if (identity.subject.startsWith("auth0|") && !identity.emailVerified) return null;

    return (await getOrLinkAuth0User({
      openId: identity.subject,
      name: identity.name,
      email: identity.email,
      loginMethod: identity.subject.split("|")[0] || "auth0",
      lastSignedIn: new Date(),
      emailVerified: identity.emailVerified,
    })) ?? null;
  } catch {
    return null;
  }
}

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await authenticateAuth0Request(opts.req);
    if (!user) user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
