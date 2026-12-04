import type { MetadataRoute } from 'next'

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/dashboard/', '/login/', '/signup/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
