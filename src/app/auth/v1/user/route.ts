import { NextResponse, type NextRequest } from 'next/server';
import { verifyDevJwt } from '@/lib/dev/dev-jwt';
import { demoUsers } from '@/lib/dev/demo-data';

export async function GET(request: NextRequest) {
  // Strict production guard
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse('Not Found', { status: 404 });
  }

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return NextResponse.json(
      { error: 'unauthorized', error_description: 'Missing bearer token' },
      { status: 401 }
    );
  }

  const payload = verifyDevJwt(token);
  if (!payload || !payload.sub) {
    return NextResponse.json(
      { error: 'unauthorized', error_description: 'Invalid token' },
      { status: 401 }
    );
  }

  const user = demoUsers.find((u) => u.id === payload.sub);
  const email = (payload.email as string) || (user ? user.email : 'demo@demo.local');
  const role = (payload.app_metadata as any)?.role || (user ? user.role : 'PARTICIPANT');
  const instituteId =
    (payload.app_metadata as any)?.institute_id || (user ? user.instituteId : '00000000-0000-4000-a000-000000000001');

  const userObj = {
    id: payload.sub,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    phone: '',
    confirmed_at: '2026-01-01T00:00:00Z',
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {
      provider: 'email',
      providers: ['email'],
      role,
      institute_id: instituteId,
    },
    user_metadata: {
      first_name: user?.firstName || 'Demo',
      last_name: user?.lastName || 'User',
      role,
      institute_id: instituteId,
    },
    created_at: '2026-01-01T00:00:00Z',
    updated_at: new Date().toISOString(),
  };

  return NextResponse.json(userObj);
}
