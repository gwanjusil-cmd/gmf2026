export function isPublicStoryOnly(): boolean {
  return import.meta.env.VITE_PUBLIC_STORY_ONLY === 'true'
}
