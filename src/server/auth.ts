import { Request, Response, Router } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import jwt from 'jsonwebtoken';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'flashcard-study-jwt-super-secret-key-2026';

// Helper to determine base URL
export function getBaseAppUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${protocol}://${host}`;
}

// Helper to get Google callback URL
export function getGoogleCallbackUrl(req: Request): string {
  const base = getBaseAppUrl(req);
  return `${base}/api/auth/google/callback`;
}

// Passport serialization
passport.serializeUser((user: any, done) => {
  done(null, user);
});

passport.deserializeUser((user: any, done) => {
  done(null, user);
});

// Configure Google Strategy if credentials provided
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (googleClientId && googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: '/api/auth/google/callback',
        proxy: true,
      },
      (accessToken, refreshToken, profile, done) => {
        const user = {
          id: profile.id,
          email: profile.emails?.[0]?.value || '',
          name: profile.displayName || profile.name?.givenName || 'Google User',
          avatar: profile.photos?.[0]?.value || '',
          provider: 'google',
        };
        return done(null, user);
      }
    )
  );
}

// 1. Auth Configuration & Status
router.get('/api/auth/config', (req: Request, res: Response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const callbackUrl = getGoogleCallbackUrl(req);
  const appUrl = getBaseAppUrl(req);

  res.json({
    googleConfigured: Boolean(clientId && process.env.GOOGLE_CLIENT_SECRET),
    googleClientId: clientId || null,
    callbackUrl,
    appUrl,
    environment: process.env.NODE_ENV || 'development',
  });
});

// 2. Generate Google OAuth Authorization URL for Popup flow
router.get('/api/auth/google/url', (req: Request, res: Response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return res.status(400).json({
      error: 'GOOGLE_CLIENT_ID is not configured in environment variables or Settings.',
      hint: 'Please provide GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env or Settings.',
    });
  }

  const callbackUrl = getGoogleCallbackUrl(req);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.json({ url: authUrl, callbackUrl });
});

// 3. Google OAuth Callback (Exchanges Code -> Creates JWT -> Sends postMessage to Parent)
const handleGoogleCallback = async (req: Request, res: Response) => {
  const code = req.query.code as string;
  const error = req.query.error as string;

  if (error) {
    return res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>Authentication Cancelled</title></head>
        <body style="font-family: system-ui, -apple-system, sans-serif; background: #0a0a0a; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center; max-width: 400px; padding: 20px;">
            <p style="color: #ef4444; font-size: 16px; font-weight: bold;">Google Authentication Error</p>
            <p style="color: #a3a3a3; font-size: 13px;">${error}</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: '${error}' }, '*');
                setTimeout(() => window.close(), 1500);
              }
            </script>
          </div>
        </body>
      </html>
    `);
  }

  if (!code) {
    return res.status(400).send('Authorization code missing.');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackUrl = getGoogleCallbackUrl(req);

  try {
    // Exchange authorization code for tokens with Google OAuth
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Failed to exchange authorization code');
    }

    // Fetch user profile from Google UserInfo endpoint
    const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = await userinfoResponse.json();

    const user = {
      id: profile.sub,
      email: profile.email,
      name: profile.name || profile.given_name || 'Google User',
      avatar: profile.picture || '',
      provider: 'google',
      createdAt: new Date().toISOString(),
    };

    // Upsert into Supabase users table (if Supabase is configured)
    try {
      const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        await fetch(`${supabaseUrl}/rest/v1/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Prefer': 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            id: user.id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            provider: user.provider,
            last_login_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }),
        });
      }
    } catch (e) {
      console.warn('Failed to upsert user to Supabase:', e);
    }

    // Sign JWT token
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '30d' });

    // Set cookie for session persistence (Iframe compatible SameSite: none, Secure: true)
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    // Render HTML response that safely posts message to parent window and closes popup
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authentication Successful</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              background-color: #09090b;
              color: #f4f4f5;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
            }
            .card {
              text-align: center;
              padding: 24px;
              background: #18181b;
              border: 1px solid #27272a;
              border-radius: 16px;
              max-width: 320px;
            }
            .spinner {
              width: 24px;
              height: 24px;
              border: 3px solid #27272a;
              border-top: 3px solid #10b981;
              border-radius: 50%;
              animation: spin 0.8s linear infinite;
              margin: 0 auto 12px;
            }
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="spinner"></div>
            <h3 style="margin: 0 0 8px; font-size: 15px;">Signed In Successfully</h3>
            <p style="margin: 0; font-size: 12px; color: #a1a1aa;">Closing window and returning to app...</p>
          </div>
          <script>
            const authPayload = {
              type: 'GOOGLE_AUTH_SUCCESS',
              token: ${JSON.stringify(token)},
              user: ${JSON.stringify(user)}
            };
            if (window.opener) {
              window.opener.postMessage(authPayload, '*');
              setTimeout(() => { window.close(); }, 500);
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    console.error('OAuth Callback Error:', err);
    res.send(`
      <!DOCTYPE html>
      <html>
        <head><title>Authentication Failed</title></head>
        <body style="font-family: system-ui, -apple-system, sans-serif; background: #09090b; color: #f4f4f5; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center; padding: 24px; background: #18181b; border: 1px solid #27272a; border-radius: 16px; max-width: 360px;">
            <p style="color: #f87171; font-weight: bold; margin-bottom: 8px;">Authentication Failed</p>
            <p style="color: #a1a1aa; font-size: 12px; margin-bottom: 16px;">${err.message || 'An error occurred during Google sign in.'}</p>
            <button onclick="window.close()" style="background: #27272a; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 12px;">Close Window</button>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', error: '${err.message}' }, '*');
              }
            </script>
          </div>
        </body>
      </html>
    `);
  }
};

router.get('/api/auth/google/callback', handleGoogleCallback);
router.get('/api/auth/google/callback/', handleGoogleCallback);

// 4. Verify Google Credential / ID Token (for Google One Tap / Google Identity Button)
router.post('/api/auth/google/verify-credential', async (req: Request, res: Response) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Credential token is required.' });
    }

    // Verify token with Google TokenInfo API
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
    if (!response.ok) {
      throw new Error('Invalid Google credential token');
    }

    const payload = await response.json();

    const user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name || payload.given_name || 'Google User',
      avatar: payload.picture || '',
      provider: 'google',
      createdAt: new Date().toISOString(),
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '30d' });

    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.json({ success: true, token, user });
  } catch (err: any) {
    console.error('Credential verification error:', err);
    res.status(401).json({ error: err.message || 'Failed to verify Google credential' });
  }
});

// 5. Get current authenticated user
router.get('/api/auth/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token && (req as any).cookies?.auth_token) {
    token = (req as any).cookies.auth_token;
  }

  if (!token) {
    return res.status(401).json({ user: null });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ user: decoded });
  } catch (err) {
    res.status(401).json({ user: null, error: 'Invalid or expired token' });
  }
});

// 6. Logout
router.post('/api/auth/logout', (req: Request, res: Response) => {
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  });
  res.json({ success: true });
});

export default router;
