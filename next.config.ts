import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
        ],
      },
    ];
  },
  webpack: (config, { isServer }) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    
    // Optimize for FFmpeg.wasm
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
      };
      
      config.module.rules.push({
        test: /\.wasm$/,
        type: 'webassembly/async',
      });
      
      // Enable WebAssembly experiments
      config.experiments = {
        ...config.experiments,
        asyncWebAssembly: true,
      };
    }
    
    return config;
  },
};

export default nextConfig;
