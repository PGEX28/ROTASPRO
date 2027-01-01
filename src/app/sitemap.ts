import type { MetadataRoute } from 'next'

const siteUrl = 'https://corretor-de-rotas-pro.vercel.app'
const lastModified = new Date('2026-12-03T00:00:00.000Z')

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: siteUrl + '/pricing',
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: siteUrl + '/guias/planilha-shopee-circuit',
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]
}
