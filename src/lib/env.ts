/**
 * Centralized environment variable validation.
 * Called at server startup via instrumentation.ts to fail fast with clear errors.
 */

const REQUIRED_VARS = [
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
] as const;

const RECOMMENDED_VARS: Record<string, string> = {
  AWS_REGION: 'us-east-1',
  ENCLIVIA_BACKEND_URL: 'http://localhost:8000',
  ENCLIVIA_API_KEY: '',
};

export function validateEnv(): void {
  const missing = REQUIRED_VARS.filter(
    (key) => !process.env[key]?.trim()
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  for (const [key, defaultValue] of Object.entries(RECOMMENDED_VARS)) {
    if (!process.env[key]) {
      console.warn(
        `[env] ${key} not set, using default: ${defaultValue || '(empty string)'}`
      );
    }
  }
}

export function getAwsConfig() {
  return {
    accessKey: process.env.AWS_ACCESS_KEY_ID!,
    secretKey: process.env.AWS_SECRET_ACCESS_KEY!,
    sessionToken: process.env.AWS_SESSION_TOKEN || undefined,
    region: process.env.AWS_REGION || 'us-east-1',
  };
}

export function getBackendConfig() {
  return {
    url: process.env.ENCLIVIA_BACKEND_URL || 'http://localhost:8000',
    apiKey: process.env.ENCLIVIA_API_KEY || '',
  };
}
