import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parseChart } from './charts.js'

const entry = (title, { artist = 'Artist', preview = 'https://audio.example/a.m4a', id = '1' } = {}) => ({
  'im:name': { label: title },
  'im:artist': { label: artist },
  'im:image': [{ label: 'https://cdn.example/cover/55x55bb.png' }, { label: 'https://cdn.example/cover/170x170bb.png' }],
  id: { attributes: { 'im:id': id } },
  link: [
    { attributes: { type: 'text/html', href: 'https://music.apple.com/song' } },
    { attributes: { type: 'audio/x-m4a', href: preview } },
  ],
})

describe('parseChart', () => {
  it('keeps the whole chart, in order, with a larger cover', () => {
    const tracks = parseChart({
      feed: {
        entry: [
          entry('Birinchi', { id: 'a', artist: 'A' }),
          entry('Ikkinchi', { id: 'b', artist: 'B', preview: 'https://audio.example/b.m4a' }),
        ],
      },
    })
    assert.equal(tracks.length, 2)
    assert.deepEqual(tracks[0], {
      rank: 1,
      id: 'a',
      title: 'Birinchi',
      artist: 'A',
      artwork: 'https://cdn.example/cover/400x400bb.png',
      thumb: 'https://cdn.example/cover/120x120bb.png',
      preview: 'https://audio.example/a.m4a',
    })
    assert.equal(tracks[1].rank, 2)
    assert.equal(tracks[1].title, 'Ikkinchi')
  })

  it('drops entries that cannot be played and renumbers the rest', () => {
    const broken = entry('Yo‘q')
    broken.link = []
    const tracks = parseChart({ feed: { entry: [broken, entry('Bor', { id: 'ok' })] } })
    assert.equal(tracks.length, 1)
    assert.equal(tracks[0].rank, 1)
    assert.equal(tracks[0].id, 'ok')
  })

  it('returns an empty chart for an unexpected payload', () => {
    assert.deepEqual(parseChart(null), [])
    assert.deepEqual(parseChart({ feed: {} }), [])
  })
})
