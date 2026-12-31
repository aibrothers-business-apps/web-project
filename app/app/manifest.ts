import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AR-BIZ Management System',
    short_name: 'AR-BIZ',
    description: 'Hệ thống quản trị điều hành & dữ liệu tập trung AR-BIZ',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f6f9',
    theme_color: '#1e3a5f',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}