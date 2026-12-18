/** @type {import('next').NextConfig} */
const nextConfig = {
  // Alias URL per peran → halaman sebenarnya (RBAC tetap dijaga middleware di /dashboard/*)
  async redirects() {
    return [
      { source: "/beranda", destination: "/dashboard", permanent: false },
      { source: "/pos", destination: "/dashboard/pos", permanent: false },
      { source: "/dapur", destination: "/dashboard/dapur", permanent: false },
      { source: "/kitchen", destination: "/dashboard/dapur", permanent: false },
      { source: "/inventori-gudang", destination: "/dashboard/inventory", permanent: false },
    ];
  },
};
export default nextConfig;
