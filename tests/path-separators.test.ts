import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// A bare slash is valid data in CLI fixtures, so check how it is used.
const literal = /['"`](?:\/|\\\\)['"`]/.source
// Allow one level of nested calls in earlier arguments, stopping at the outer closing parenthesis.
const call = /\b(?:split|startsWith|endsWith)\s*\(|\b(?:join|resolve)\s*\((?:(?:[^()]|\([^()]*\))*,)?/.source
const literalSeparator = new RegExp(String.raw`(?:${call}|\+)\s*${literal}|${literal}\s*\+`)

describe('native path separators', () => {
  it.each(['src', 'tests'])('checks path operations in %s', (dir) => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..', dir)
    const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      const path = join(root, file)
      const match = readFileSync(path, 'utf8').match(literalSeparator)
      expect(match?.[0], path).toBeUndefined()
    }
  })

  it.each(["'/'", String.raw`"\\"`])('detects a hard-coded %s', (separator) => {
    expect(`path.split(${separator})`).toMatch(literalSeparator)
    expect(`parts.join(${separator})`).toMatch(literalSeparator)
    expect(`join(\n  tmpdir(),\n  ${separator}, name)`).toMatch(literalSeparator)
    expect(`resolve(process.cwd(), ${separator}, file)`).toMatch(literalSeparator)
    expect(`path.startsWith(${separator})`).toMatch(literalSeparator)
    expect(`dir + ${separator} + name`).toMatch(literalSeparator)
    expect(`${separator} + name`).toMatch(literalSeparator)
    expect(`const args = [join(tmpdir(), 'x'), ${separator}]`).not.toMatch(literalSeparator)
  })
})
