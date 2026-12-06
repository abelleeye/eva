import { describe, expect, it } from 'vitest'
import { formatJson, jsonToCsv, jsonToYaml, minifyJson, queryJsonPath, sortJson, yamlToJson } from './convert'

describe('json tools', () => {
  it('formats and minifies', () => {
    expect(formatJson('{"a":1}')).toBe('{\n  "a": 1\n}')
    expect(minifyJson('{ "a": 1 }')).toBe('{"a":1}')
  })
  it('throws on invalid json', () => {
    expect(() => formatJson('{')).toThrow()
  })
  it('sorts keys deeply', () => {
    expect(JSON.parse(sortJson('{"b":{"d":1,"c":2},"a":1}'))).toEqual({ a: 1, b: { c: 2, d: 1 } })
    expect(Object.keys(JSON.parse(sortJson('{"b":1,"a":2}')))).toEqual(['a', 'b'])
  })
  it('yaml round trip', () => {
    const y = jsonToYaml('{"a":[1,2]}')
    expect(JSON.parse(yamlToJson(y))).toEqual({ a: [1, 2] })
  })
  it('csv escapes cells', () => {
    expect(jsonToCsv('[{"a":1,"b":"x,y"},{"a":2}]')).toBe('a,b\n1,"x,y"\n2,')
    expect(() => jsonToCsv('{}')).toThrow()
  })
  it('jsonpath query', () => {
    expect(JSON.parse(queryJsonPath('{"a":[{"n":1},{"n":2}]}', '$.a[*].n'))).toEqual([1, 2])
  })
})
