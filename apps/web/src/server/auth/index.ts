import { NextResponse } from "next/server";

/**
 * Authentication has been disabled. These helpers provide no-op implementations so that
 * existing imports continue to work without enforcing any auth logic.
 */
export const auth = async () => null;

export const handlers = {
  GET: async () =>
    NextResponse.json(
      { error: "Authentication is disabled" },
      { status: 404 },
    ),
  POST: async () =>
    NextResponse.json(
      { error: "Authentication is disabled" },
      { status: 404 },
    ),
};

export const signIn = async () => {
  throw new Error("Authentication is disabled.");
};

export const signOut = async () => {
  // No-op: nothing to sign out when auth is disabled.
};
