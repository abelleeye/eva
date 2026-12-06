const CJK = /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/gu

export function stats(text: string) {
  const cjk = (text.match(CJK) ?? []).length
  const words = (text.replace(CJK, ' ').match(/[\p{L}\p{N}'’-]+/gu) ?? []).length
  const total = cjk + words
  return {
    words: total,
    chars: text.length,
    lines: text === '' ? 0 : text.split('\n').length,
    minutes: total === 0 ? 0 : Math.max(1, Math.ceil(words / 230 + cjk / 400)),
  }
}
