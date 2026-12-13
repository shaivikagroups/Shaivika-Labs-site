/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  async rewrites() {
    const api = process.env.API_PROXY || 'http://127.0.0.1:4100';
    return [{ source: '/uploads/:path*', destination: `${api}/uploads/:path*` }];
  },
};

export default nextConfig;
