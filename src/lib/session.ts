import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "jurnal_pkl_admin_session";
export const STUDENT_SESSION_COOKIE = "jurnal_pkl_student_session";

const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam
const STUDENT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 jam

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidSiswaId(value: unknown): value is string | number {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (UUID_REGEX.test(trimmed)) return true;
    const num = Number(trimmed);
    return Number.isInteger(num) && num > 0 && String(num) === trimmed;
  }
  return false;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("Variabel lingkungan SESSION_SECRET minimal 16 karakter.");
  }
  return secret;
}

interface AdminSessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

export interface StudentSessionPayload {
  role: "student";
  siswaId: string | number;
  kode: string;
  nama: string;
  iat: number;
  exp: number;
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function createSignedToken<T extends { exp: number }>(
  payload: T,
  secret: string,
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encoded, secret);
  return `${encoded}.${signature}`;
}

function verifySignedToken<T extends { exp?: number }>(
  token: string | undefined,
): T | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const secret = getSessionSecret();
    const expectedSig = signPayload(encoded, secret);

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as T;

    const now = Math.floor(Date.now() / 1000);
    if (typeof decoded.exp !== "number" || decoded.exp <= now) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export function createSessionToken(): string {
  const secret = getSessionSecret();
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    role: "admin",
    iat: now,
    exp: now + ADMIN_SESSION_MAX_AGE_SECONDS,
  };
  return createSignedToken(payload, secret);
}

export function verifySessionToken(
  token: string | undefined,
): AdminSessionPayload | null {
  const decoded = verifySignedToken<AdminSessionPayload>(token);
  if (!decoded || decoded.role !== "admin") return null;
  return decoded;
}

export function getSessionCookieOptions(
  maxAgeSeconds: number = ADMIN_SESSION_MAX_AGE_SECONDS,
) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function setAdminSession(): Promise<void> {
  const token = createSessionToken();
  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_SESSION_COOKIE,
    token,
    getSessionCookieOptions(ADMIN_SESSION_MAX_AGE_SECONDS),
  );
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token) !== null;
}

export async function setStudentSession(student: {
  siswaId: string | number;
  kode: string;
  nama: string;
}): Promise<void> {
  const secret = getSessionSecret();
  const now = Math.floor(Date.now() / 1000);
  const normalizedId =
    typeof student.siswaId === "string"
      ? student.siswaId.trim()
      : student.siswaId;
  const payload: StudentSessionPayload = {
    role: "student",
    siswaId: normalizedId,
    kode: student.kode.trim(),
    nama: student.nama.trim(),
    iat: now,
    exp: now + STUDENT_SESSION_MAX_AGE_SECONDS,
  };
  const token = createSignedToken(payload, secret);
  const cookieStore = await cookies();
  cookieStore.set(
    STUDENT_SESSION_COOKIE,
    token,
    getSessionCookieOptions(STUDENT_SESSION_MAX_AGE_SECONDS),
  );
}

export async function clearStudentSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(STUDENT_SESSION_COOKIE);
}

export async function getStudentSession(): Promise<{
  siswaId: string | number;
  kode: string;
  nama: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const decoded = verifySignedToken<StudentSessionPayload>(token);

  if (
    !decoded ||
    decoded.role !== "student" ||
    !isValidSiswaId(decoded.siswaId) ||
    typeof decoded.kode !== "string" ||
    !decoded.kode.trim() ||
    typeof decoded.nama !== "string" ||
    !decoded.nama.trim()
  ) {
    return null;
  }

  const cleanId =
    typeof decoded.siswaId === "string"
      ? decoded.siswaId.trim()
      : decoded.siswaId;

  return {
    siswaId: cleanId,
    kode: decoded.kode.trim(),
    nama: decoded.nama.trim(),
  };
}
