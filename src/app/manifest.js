export default function manifest() {
  return {
    name: 'Apexguard - Doorstep Screen Protector Installation',
    short_name: 'Apexguard',
    description:
      'Choose a compatible protector, pick a convenient time, and get professional installation at your doorstep within 1 hour.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#4361EE',
    icons: [
      {
        src: '/logo.webp',
        sizes: '192x192',
        type: 'image/webp',
      },
      {
        src: '/logo.webp',
        sizes: '512x512',
        type: 'image/webp',
      },
    ],
  }
}
