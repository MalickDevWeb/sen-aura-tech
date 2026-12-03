import type { CloudinaryDropzoneProps } from "./types";

export const ACCEPT: Record<NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4,video/webm,video/quicktime",
  document: ".pdf,.doc,.docx,.ppt,.pptx",
  image_or_video: "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime",
  all: "image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx",
};

export const HINT: Record<NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>, string> = {
  image: "JPG, PNG ou WEBP",
  video: "MP4, WebM ou MOV",
  document: "PDF, DOC ou PPT",
  image_or_video: "Photo (JPG, PNG, WEBP) ou vidéo (MP4, WebM)",
  all: "Image, vidéo ou document",
};

export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
export const looksVideo = (url?: string) =>
  /\.(mp4|webm|mov)(\?|$)/i.test(url || "") || (url || "").includes("/video/");
export const looksPdf = (url?: string) => /\.pdf(\?|$)/i.test(url || "");
