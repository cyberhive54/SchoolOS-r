import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  turbopack: {},
  allowedDevOrigins: ['*'],
  outputFileTracingRoot: '/home/runner/workspace/frontend',
};

export default nextConfig;
