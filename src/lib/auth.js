import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import User from '@/models/User';
import dbConnect from './db';

const JWT_SECRET = process.env.JWT_SECRET;

export const signToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE_IN || '30d',
  });
};

export const verifyToken = (token) => {
  if (!token || token === 'null' || token === 'undefined') return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
};

export const getUserFromRequest = async (req) => {
  // 1. Try Authorization Bearer header first
  const authHeader = req?.headers?.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    const verified = verifyToken(bearerToken);
    if (verified) return verified;
  }

  // 2. Fall back to HttpOnly cookie (handles stale/invalid localStorage tokens)
  try {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get('token')?.value;
    const verified = verifyToken(cookieToken);
    if (verified) return verified;
  } catch {
    // cookies() may not be available in all contexts
  }

  // 3. Also check req.cookies if provided (NextRequest)
  const reqCookieToken = req?.cookies?.get?.('token')?.value;
  if (reqCookieToken) {
    return verifyToken(reqCookieToken);
  }

  return null;
};

export const getFullUserFromRequest = async (req) => {
  await dbConnect();

  // Check both Bearer token and HttpOnly cookie — if Bearer is a non-admin or stale
  // while the HttpOnly cookie has an active session (or vice versa), resolve cleanly.
  const candidates = [];

  const authHeader = req?.headers?.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7).trim());
    if (payload?.userId) candidates.push(payload.userId);
  }

  try {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get('token')?.value;
    const payload = verifyToken(cookieToken);
    if (payload?.userId && !candidates.includes(payload.userId)) {
      candidates.push(payload.userId);
    }
  } catch {
    // ignore
  }

  const reqCookieToken = req?.cookies?.get?.('token')?.value;
  if (reqCookieToken) {
    const payload = verifyToken(reqCookieToken);
    if (payload?.userId && !candidates.includes(payload.userId)) {
      candidates.push(payload.userId);
    }
  }

  if (candidates.length === 0) return null;

  let fallbackAdmin = null;
  let fallbackUser = null;
  for (const userId of candidates) {
    try {
      const user = await User.findById(userId).select('-password');
      if (!user || user.isBanned) continue;
      if (user.role === 'superadmin') return user;
      if (user.role === 'admin' && !fallbackAdmin) fallbackAdmin = user;
      if (!fallbackUser) fallbackUser = user;
    } catch {
      // continue to next candidate
    }
  }

  return fallbackAdmin || fallbackUser;
};

export const isSuperAdmin = (user) => {
  return Boolean(user && user.role === 'superadmin');
};

export const isAdmin = (user) => {
  return Boolean(user && (user.role === 'admin' || user.role === 'superadmin'));
};

export const isAuth = (user) => {
  return Boolean(user);
};
