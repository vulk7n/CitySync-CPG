import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },

  productionBrowserSourceMaps: false, // Disables source maps
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'openweathermap.org',
        port: '',
        pathname: '/**',
      },
    ],
  },
  output: 'standalone',
  // turbopack: {} tells Next.js we are aware of Turbopack + Webpack config co-existence
  turbopack: {},
  webpack: (config, { isServer }) => {
    // Exclude express from client/edge bundles
    if (!isServer) {
      config.externals.push('express');
    }
    return config;
  },
};

export default nextConfig;
