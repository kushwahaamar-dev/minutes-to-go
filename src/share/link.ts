/** The address without a corner. The picture and the link never say where anybody is. */
export function withoutPosition(link: string): string {
  const url = new URL(link);
  const params = new URLSearchParams(url.hash.replace(/^#/, ""));
  params.delete("at");
  const hash = params.toString().replace(/%2C/g, ",").replace(/%3A/g, ":");
  url.hash = hash;
  return url.href.replace(/#$/, "");
}
