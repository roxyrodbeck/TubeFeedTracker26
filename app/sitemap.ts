import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/resources", "/resources/how-to-calculate-tube-feed-rate", "/about"].map((path) => ({
    url: `https://tubefeedrate.com${path}`,
  }))
}
