// Minifier CSS zero-dependency yang aman untuk sintaks modern
// (mempertahankan string, url(...), @media, dan spasi wajib di dalam calc()/clamp()).

export function minifyCss(css: string): string {
  const strings: string[] = []
  // 1. Lindungi literal string ("..." / '...') dan url(...)
  let out = css.replace(/\/\*[\s\S]*?\*\//g, "")
  out = out.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]+\)/g, (m) => {
    strings.push(m)
    return `__STR_${strings.length - 1}__`
  })

  // 2. Rapatkan whitespace & tanda baca CSS tanpa merusak operator +/- di calc()
  out = out
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>~])\s*/g, "$1")
    .replace(/;}/g, "}")
    // Kembalikan spasi sebelum '(' pada @media / and (...) / not (...)
    .replace(/\b(and|or|not)\(/gi, "$1 (")
    .trim()

  // 3. Kembalikan literal string yang dilindungi
  return out.replace(/__STR_(\d+)__/g, (_m, i: string) => strings[Number(i)]!)
}
