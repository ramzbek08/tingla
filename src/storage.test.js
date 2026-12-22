import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readStored, sanitizeFavorites, toggleFavorite } from './storage.js'

describe('storage helpers', () => {
  it('falls back when localStorage is unavailable', () => {
    assert.equal(readStored('anything', 'fallback'), 'fallback')
  })

  it('toggles favorites without mutating the original list', () => {
    const list = ['a']
    assert.deepEqual(toggleFavorite(list, 'b'), ['a', 'b'])
    assert.deepEqual(toggleFavorite(list, 'a'), [])
    assert.deepEqual(list, ['a'])
  })

  it('discards corrupted favorites data', () => {
    assert.deepEqual(sanitizeFavorites('oops'), [])
    assert.deepEqual(sanitizeFavorites(['a', 3, null]), ['a'])
  })
})
