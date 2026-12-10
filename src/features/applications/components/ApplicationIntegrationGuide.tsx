import React, { useEffect, useState } from 'react';
import {
  Code,
  Copy,
  Check,
  Globe,
  Layers,
  Terminal,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  getIntegrationMetadata,
  ApplicationIntegrationMetadata,
} from '../services/applicationIntegrationService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationIntegrationGuideProps {
  applicationId: string;
}

export const ApplicationIntegrationGuide: React.FC<ApplicationIntegrationGuideProps> = ({
  applicationId,
}) => {
  const [metadata, setMetadata] = useState<ApplicationIntegrationMetadata | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeCodeTab, setActiveCodeTab] = useState<'hosted-login' | 'react' | 'node' | 'curl'>('react');

  useEffect(() => {
    let isMounted = true;
    async function loadMetadata() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await getIntegrationMetadata(applicationId);
        if (isMounted) {
          setMetadata(data);
        }
      } catch (err) {
        if (isMounted) {
          if (err instanceof ApiClientError) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('Failed to load application integration metadata.');
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadMetadata();
    return () => {
      isMounted = false;
    };
  }, [applicationId]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading integration endpoints...</p>
      </div>
    );
  }

  if (errorMessage || !metadata) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
          <div className="text-sm font-medium">
            {errorMessage || 'Unable to retrieve integration metadata.'}
          </div>
        </div>
      </div>
    );
  }

  const baseUrl = metadata.tokenEndpoint.replace(/\/api\/v1\/oauth\/token$/, '');
  const hostedSessionEndpoint = `${baseUrl}/api/v1/hosted-login/sessions`;
  const hostedLoginUrl = `${baseUrl.replace(/:\d+$/, ':5173')}/hosted-login?token={bootstrapToken}`;

  const endpoints = [
    { label: 'Hosted Login Session API (Epic 28)', key: 'hosted-session', url: hostedSessionEndpoint },
    { label: 'Hosted Login UI URL', key: 'hosted-url', url: hostedLoginUrl },
    { label: 'Authorization Endpoint', key: 'auth', url: metadata.authorizationEndpoint },
    { label: 'Token Endpoint', key: 'token', url: metadata.tokenEndpoint },
    { label: 'UserInfo Endpoint', key: 'userinfo', url: metadata.userinfoEndpoint },
    { label: 'JWKS Endpoint', key: 'jwks', url: metadata.jwksEndpoint },
    { label: 'OpenID Discovery', key: 'discovery', url: metadata.discoveryEndpoint },
  ];

  const primaryRedirectUri =
    metadata.redirectUris.length > 0
      ? metadata.redirectUris[0]
      : 'https://your-app.example.com/callback';

  const hostedLoginSnippet = `// Complete Flow: Server-to-Server Hosted Login, Code Exchange & Local JWT Decryption
import express from 'express';
import crypto from 'crypto';

const app = express();
const ALETHIA_API = '${baseUrl}';
const CLIENT_ID = '${metadata.clientId}';
const CLIENT_SECRET = process.env.ALETHIA_CLIENT_SECRET;
const REDIRECT_URI = '${primaryRedirectUri}';

// Helper: Locally verify and decode HS256 JWT using client secret (Zero remote API calls!)
function verifyAndDecodeToken(token, clientSecret, expectedAudience) {
  const [headerB64, payloadB64, signatureB64] = token.split('.');
  
  // 1. Verify HMAC-SHA256 signature using your unique client secret
  const expectedSig = crypto
    .createHmac('sha256', clientSecret)
    .update(\`\${headerB64}.\${payloadB64}\`)
    .digest('base64url');

  const sigBuf = Buffer.from(signatureB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Token signature invalid: secret mismatch or token tampered');
  }

  // 2. Decode claims
  const claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));

  // 3. Verify Audience (ensures tokens from other applications are rejected)
  if (expectedAudience && claims.aud !== expectedAudience && claims.client_id !== expectedAudience) {
    throw new Error(\`Audience mismatch: expected \${expectedAudience}, got \${claims.aud}\`);
  }

  // 4. Verify Expiration
  if (claims.exp && claims.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }

  return claims;
}

// 1. Get Application Access Token (client_credentials)
async function getApplicationToken() {
  const res = await fetch(\`\${ALETHIA_API}/api/v1/oauth/token\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  });
  const data = await res.json();
  return data.access_token;
}

// 2. Initiate Hosted Login Session & Redirect User
app.get('/login', async (req, res) => {
  const appToken = await getApplicationToken();
  const state = crypto.randomUUID();

  const sessionRes = await fetch(\`\${ALETHIA_API}/api/v1/hosted-login/sessions\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${appToken}\`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      redirect_uri: REDIRECT_URI,
      state,
    }),
  });
  const session = await sessionRes.json();
  // Redirect user to Alethia's Hosted Login UI (user logs in & grants consent on first visit)
  res.redirect(session.data.login_url);
});

// 3. Receive OAuth Callback, Exchange Code & Verify Token Locally
app.get('/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  if (error) {
    return res.status(400).send(\`Authentication error: \${error_description || error}\`);
  }

  // Exchange authorization code for tokens
  const tokenRes = await fetch(\`\${ALETHIA_API}/api/v1/oauth/token\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code: String(code),
      redirect_uri: REDIRECT_URI,
    }),
  });
  const tokens = await tokenRes.json();

  // Local Verification: Verify HMAC-SHA256 signature and extract user claims directly
  // No need to query /oauth/userinfo on every request!
  const verifiedUserClaims = verifyAndDecodeToken(tokens.access_token, CLIENT_SECRET, CLIENT_ID);

  res.json({
    message: 'Authentication successful (locally verified)',
    user: {
      id: verifiedUserClaims.sub,
      email: verifiedUserClaims.email,
      name: verifiedUserClaims.name,
      scope: verifiedUserClaims.scope,
    },
    tokens,
  });
});`;

  const reactSnippet = `// 1. Redirect user to Alethia OAuth with PKCE
const state = crypto.randomUUID();
sessionStorage.setItem('oauth_state', state);

const codeVerifier = generateRandomString(64);
sessionStorage.setItem('code_verifier', codeVerifier);
const codeChallenge = await sha256Base64Url(codeVerifier);

const authUrl = new URL('${metadata.authorizationEndpoint}');
authUrl.searchParams.set('client_id', '${metadata.clientId}');
authUrl.searchParams.set('redirect_uri', '${primaryRedirectUri}');
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'openid profile email');
authUrl.searchParams.set('state', state);
authUrl.searchParams.set('code_challenge', codeChallenge);
authUrl.searchParams.set('code_challenge_method', 'S256');

window.location.href = authUrl.toString();

// 2. Handle Callback & Exchange Code
const params = new URLSearchParams(window.location.search);
const code = params.get('code');
const returnedState = params.get('state');

if (returnedState !== sessionStorage.getItem('oauth_state')) {
  throw new Error('CSRF State mismatch');
}

const tokenRes = await fetch('${metadata.tokenEndpoint}', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: '${metadata.clientId}',
    redirect_uri: '${primaryRedirectUri}',
    code,
    code_verifier: sessionStorage.getItem('code_verifier'),
  }),
});
const tokens = await tokenRes.json();
console.log('Access token:', tokens.access_token);`;

  const nodeSnippet = `// Node.js Backend Token Exchange & Local Client Secret Verification
import express from 'express';
import crypto from 'crypto';

const app = express();
const CLIENT_ID = '${metadata.clientId}';
const CLIENT_SECRET = process.env.ALETHIA_CLIENT_SECRET;

// Helper: Verify HMAC-SHA256 signature locally with client secret (no remote /userinfo call)
function verifyToken(token) {
  const [headerB64, payloadB64, signatureB64] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', CLIENT_SECRET)
    .update(\`\${headerB64}.\${payloadB64}\`)
    .digest('base64url');

  const sigBuf = Buffer.from(signatureB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid signature: token was not issued for this client secret');
  }

  const claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  
  // Cross-app isolation check: ensure audience matches our client_id
  if (claims.aud !== CLIENT_ID && claims.client_id !== CLIENT_ID) {
    throw new Error('Audience mismatch: token belongs to a different application');
  }
  return claims;
}

app.get('/callback', async (req, res) => {
  const { code } = req.query;

  const response = await fetch('${metadata.tokenEndpoint}', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(\`${metadata.clientId}:\${CLIENT_SECRET}\`).toString('base64')
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: String(code),
      redirect_uri: '${primaryRedirectUri}'
    })
  });

  const tokens = await response.json();
  
  // Verify & extract user profile directly from access token locally:
  const user = verifyToken(tokens.access_token);
  // user contains: { sub, email, name, scope, tenant_id, client_id, exp }
  res.json({ message: 'Locally verified!', user, tokens });
});`;

  const curlSnippet = `# 1. Test OpenID Discovery
curl -X GET "${metadata.discoveryEndpoint}"

# 2. Exchange Authorization Code for Tokens
curl -X POST "${metadata.tokenEndpoint}" \\
  -H "Content-Type: application/x-www-form-urlencoded" \\
  -d "grant_type=authorization_code" \\
  -d "client_id=${metadata.clientId}" \\
  -d "client_secret=\$ALETHIA_CLIENT_SECRET" \\
  -d "code=AUTH_CODE_HERE" \\
  -d "redirect_uri=${primaryRedirectUri}"

# 3. Retrieve Authenticated User Info
curl -X GET "${metadata.userinfoEndpoint}" \\
  -H "Authorization: Bearer <ACCESS_TOKEN>"`;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
            <Code className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-gray-900">Developer Integration Guide</h2>
        </div>
        <p className="text-sm text-gray-500">
          Everything you need to integrate <span className="font-semibold">{metadata.name}</span>{' '}
          with Alethia OAuth 2.0 and OpenID Connect.
        </p>
      </div>

      {/* Endpoints Discovery Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
            <Globe className="w-4 h-4 text-green-600" />
            <span>OAuth 2.0 / OIDC Endpoints</span>
          </h3>
          <span className="text-xs text-gray-400">Issuer: {metadata.issuer}</span>
        </div>

        <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
          {endpoints.map((ep) => (
            <div
              key={ep.key}
              className="p-3.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gray-50/50 hover:bg-gray-50 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-gray-700 block mb-0.5">
                  {ep.label}
                </span>
                <code
                  data-testid={`endpoint-${ep.key}`}
                  className="text-xs font-mono text-gray-600 truncate block select-all"
                >
                  {ep.url}
                </code>
              </div>
              <button
                type="button"
                data-testid={`copy-${ep.key}-button`}
                onClick={() => handleCopy(ep.url, ep.key)}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-white text-xs font-medium text-gray-700 transition-colors self-start sm:self-auto flex-shrink-0"
              >
                {copiedKey === ep.key ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span className="text-green-600 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Authorization Code Flow Diagram */}
      <div className="border border-gray-200 rounded-xl p-5 space-y-4 bg-gradient-to-br from-gray-50/80 to-white">
        <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
          <Layers className="w-4 h-4 text-green-600" />
          <span>OAuth 2.0 + PKCE Authentication Flow</span>
        </h3>
        <p className="text-xs text-gray-500">
          Alethia supports standard OAuth 2.0 Authorization Code Flow with mandatory PKCE for public
          clients.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">
              Step 1
            </span>
            <p className="text-xs font-semibold text-gray-900">Generate PKCE</p>
            <p className="text-[11px] text-gray-500">
              Create random <code>code_verifier</code> and hash with SHA-256 for{' '}
              <code>code_challenge</code>.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">
              Step 2
            </span>
            <p className="text-xs font-semibold text-gray-900">Login & Consent</p>
            <p className="text-[11px] text-gray-500">
              Users authenticate with app-specific providers and review scopes on a dedicated consent screen.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">
              Step 3
            </span>
            <p className="text-xs font-semibold text-gray-900">Exchange Code</p>
            <p className="text-[11px] text-gray-500">
              POST authorization code & <code>client_secret</code> to <code>/oauth/token</code>.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">
              Step 4
            </span>
            <p className="text-xs font-semibold text-gray-900">Verify Locally</p>
            <p className="text-[11px] text-gray-500">
              Directly verify HMAC-SHA256 signature with your Client Secret to extract user claims without remote API calls.
            </p>
          </div>
        </div>
      </div>

      {/* Code Examples */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-green-600" />
            <span>Integration Code Examples</span>
          </h3>

          <div className="flex items-center bg-gray-100 p-1 rounded-xl">
            <button
              type="button"
              data-testid="tab-hosted-login"
              onClick={() => setActiveCodeTab('hosted-login')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                activeCodeTab === 'hosted-login'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Hosted Login (Epic 28)
            </button>
            <button
              type="button"
              data-testid="tab-react"
              onClick={() => setActiveCodeTab('react')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                activeCodeTab === 'react'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              React / SPA
            </button>
            <button
              type="button"
              data-testid="tab-node"
              onClick={() => setActiveCodeTab('node')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                activeCodeTab === 'node'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Node.js
            </button>
            <button
              type="button"
              data-testid="tab-curl"
              onClick={() => setActiveCodeTab('curl')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                activeCodeTab === 'curl'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              cURL
            </button>
          </div>
        </div>

        <div className="relative">
          <pre
            data-testid="code-snippet-display"
            className="p-4 sm:p-5 rounded-2xl bg-gray-900 text-gray-100 text-xs font-mono overflow-x-auto leading-relaxed border border-gray-800 shadow-inner"
          >
            {activeCodeTab === 'hosted-login' && hostedLoginSnippet}
            {activeCodeTab === 'react' && reactSnippet}
            {activeCodeTab === 'node' && nodeSnippet}
            {activeCodeTab === 'curl' && curlSnippet}
          </pre>

          <button
            type="button"
            data-testid="copy-code-button"
            onClick={() =>
              handleCopy(
                activeCodeTab === 'hosted-login'
                  ? hostedLoginSnippet
                  : activeCodeTab === 'react'
                  ? reactSnippet
                  : activeCodeTab === 'node'
                  ? nodeSnippet
                  : curlSnippet,
                'code',
              )
            }
            className="absolute top-3 right-3 flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium border border-gray-700 transition-colors shadow-sm"
          >
            {copiedKey === 'code' ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-400" />
                <span className="text-green-400 font-semibold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Security Best Practices */}
      <div className="bg-emerald-50/60 rounded-xl p-5 border border-emerald-200/80 flex items-start space-x-3 text-emerald-950">
        <ShieldCheck className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <strong className="block text-emerald-900 font-bold">
            Security & Implementation Guidelines
          </strong>
          <ul className="list-disc pl-4 space-y-1 text-emerald-800">
            <li>
              <strong>Direct Local Token Verification:</strong> Access tokens are symmetrically signed using HMAC-SHA256 with your application&apos;s unique <code>client_secret</code>. Verify signatures and extract user identity claims (<code>email</code>, <code>name</code>, <code>sub</code>) locally using native crypto—no need to invoke Alethia APIs on every incoming request.
            </li>
            <li>
              <strong>Application Token Isolation:</strong> Tokens issued for Application A are bound to its unique client secret and <code>aud</code> claim. Application B will immediately reject tokens from Application A due to cryptographic signature mismatch and audience validation.
            </li>
            <li>
              <strong>Isolated Auth & First-Time Consent:</strong> Cross-application SSO auto-login is disabled. Users authenticate using only the providers configured for your application, and are presented with an OAuth Consent Screen on their first visit.
            </li>
            <li>
              Always validate the <code>state</code> parameter on OAuth callback to prevent CSRF attacks.
            </li>
            <li>
              Store tokens securely: avoid exposing Refresh Tokens in localStorage; use HTTP-only, SameSite cookies or backend sessions.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
