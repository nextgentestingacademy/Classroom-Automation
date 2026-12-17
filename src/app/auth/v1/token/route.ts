import { NextResponse, type NextRequest } from 'next/server';
import { demoUsers, DEMO_PASSWORD } from '@/lib/dev/demo-data';
import { createDevJwt } from '@/lib/dev/dev-jwt';

export async function POST(request: NextRequest) {
  // Strict production guard
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse('Not Found', { status: 404 });
  }

  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      // urlencoded fallback
      const text = await request.text();
      const params = new URLSearchParams(text);
      body = {
        email: params.get('email'),
        password: params.get('password'),
      };
    }

    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'invalid_request', error_description: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Match against demo accounts
    const user = demoUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user || password !== DEMO_PASSWORD) {
      return NextResponse.json(
        { error: 'invalid_grant', error_description: 'Invalid login credentials' },
        { status: 400 }
      );
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    const expSeconds = nowSeconds + 3600 * 24; // 24 hours

    const tokenPayload = {
      iss: 'supabase-demo',
      sub: user.id,
      aud: 'authenticated',
      exp: expSeconds,
      iat: nowSeconds,
      email: user.email,
      phone: '',
      app_metadata: {
        provider: 'email',
        providers: ['email'],
        role: user.role,
        institute_id: user.instituteId,
      },
      user_metadata: {
        first_name: user.firstName,
        last_name: user.lastName,
        role: user.role,
        institute_id: user.instituteId,
      },
      role: 'authenticated',
      session_id: 'demo-session-token',
    };

    const accessToken = createDevJwt(tokenPayload);

    const userObj = {
      id: user.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: user.email,
      email_confirmed_at: '2026-01-01T00:00:00Z',
      phone: '',
      confirmed_at: '2026-01-01T00:00:00Z',
      last_sign_in_at: new Date().toISOString(),
      app_metadata: tokenPayload.app_metadata,
      user_metadata: tokenPayload.user_metadata,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: new Date().toISOString(),
    };

    return NextResponse.json({
      access_token: accessToken,
      token_type: 'bearer',
      expires_in: 3600 * 24,
      refresh_token: accessToken,
      user: userObj,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'server_error', error_description: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
