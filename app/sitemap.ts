import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/resources", "/about"].map((path) => ({
    url: `https://tubefeedrate.com${path}`,
  }))
}
