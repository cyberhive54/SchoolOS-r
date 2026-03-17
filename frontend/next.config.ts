import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  turbopack: {},
  allowedDevOrigins: [
    '*.janeway.replit.dev',
    '*.replit.dev',
    '*.repl.co',
    'localhost',
  ],
  outputFileTracingRoot: '/home/runner/workspace/frontend',
};

export default nextConfig;
