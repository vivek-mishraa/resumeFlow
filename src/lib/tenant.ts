import { verifyJwt } from './jwt';
import { NextRequest, NextResponse } from 'next/server';

export async function requireTenant(req: NextRequest | Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { user: null, error: NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 }) };
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyJwt(token) as { id: string; email: string } | null;

  if (!decoded || !decoded.id) {
    return { user: null, error: NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 }) };
  }

  return { user: { id: decoded.id, email: decoded.email }, error: null };
}
