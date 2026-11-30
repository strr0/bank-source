export function taxonomyColor(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  const hue = hash % 360
  return {
    backgroundColor: `hsl(${hue} 48% 91%)`,
    color: `hsl(${hue} 36% 34%)`,
  }
}
