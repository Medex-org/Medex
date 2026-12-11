import posts from "@/data/medxPosts.json";

export type InstagramMediaType = "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";

export interface InstagramPost {
  id: string;
  shortcode: string;
  caption: string;
  mediaType: InstagramMediaType;
  image: string;
  permalink: string;
  timestamp: string;
  alt: string;
}

export const MEDX_INSTAGRAM_POSTS = posts as InstagramPost[];
