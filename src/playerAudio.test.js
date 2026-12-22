import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyAudioSettings,
  applyMediaSession,
  formatCountdown,
  isEditableTarget,
  parseStoredVolume,
  playLiveStream,
  reconnectDelay,
  stopLiveStream,
} from './playerAudio.js'

function fakeAudio() {
  const calls = []
  const attrs = {}
  return {
    calls,
    get src() {
      return attrs.src
    },
    set src(value) {
      calls.push(`src=${value}`)
      attrs.src = value
    },
    play() {
      calls.push('play')
      return Promise.resolve()
    },
    pause() {
      calls.push('pause')
    },
    load() {
      calls.push('load')
    },
    removeAttribute(name) {
      calls.push(`remove:${name}`)
      delete attrs[name]
    },
  }
}

describe('parseStoredVolume', () => {
  it('uses the saved numeric volume', () => {
    assert.equal(parseStoredVolume('0.4'), 0.4)
    assert.equal(parseStoredVolume(0.4), 0.4)
  })

  it('falls back when the stored value is not a finite number', () => {
    assert.equal(parseStoredVolume('abc'), 0.8)
    assert.equal(parseStoredVolume(null), 0.8)
  })

  it('clamps values to the 0–1 range', () => {
    assert.equal(parseStoredVolume('1.5'), 1)
    assert.equal(parseStoredVolume('-0.2'), 0)
  })
})

describe('applyAudioSettings', () => {
  it('does nothing when the audio element is not mounted yet', () => {
    assert.equal(applyAudioSettings(null, { volume: 0.4, muted: true }), false)
  })

  it('applies volume and mute after the audio element exists', () => {
    const audio = { volume: 1, muted: false }
    assert.equal(applyAudioSettings(audio, { volume: 0.4, muted: true }), true)
    assert.equal(audio.volume, 0.4)
    assert.equal(audio.muted, true)
  })
})

describe('live stream control', () => {
  it('assigns the stream url before playing so a resume reconnects to the live edge', async () => {
    const audio = fakeAudio()
    await playLiveStream(audio, 'https://example.com/live')
    assert.deepEqual(audio.calls, ['src=https://example.com/live', 'play'])
  })

  it('rejects when there is no audio element', async () => {
    await assert.rejects(playLiveStream(null, 'x'))
  })

  it('drops the source on stop so the stream stops downloading', () => {
    const audio = fakeAudio()
    audio.src = 'https://example.com/live'
    audio.calls.length = 0
    stopLiveStream(audio)
    assert.deepEqual(audio.calls, ['pause', 'remove:src', 'load'])
    assert.equal(audio.src, undefined)
  })
})

describe('reconnectDelay', () => {
  it('backs off exponentially and caps the wait', () => {
    assert.deepEqual([0, 1, 2, 3].map((n) => reconnectDelay(n)), [1000, 2000, 4000, 8000])
    assert.equal(reconnectDelay(10), 15_000)
  })
})

describe('formatCountdown', () => {
  it('formats remaining time as m:ss', () => {
    assert.equal(formatCountdown(90_000), '1:30')
    assert.equal(formatCountdown(5_400), '0:06')
    assert.equal(formatCountdown(-1), '0:00')
  })
})

describe('isEditableTarget', () => {
  it('ignores shortcuts while typing but not on buttons', () => {
    assert.equal(isEditableTarget({ tagName: 'INPUT' }), true)
    assert.equal(isEditableTarget({ tagName: 'DIV', isContentEditable: true }), true)
    assert.equal(isEditableTarget({ tagName: 'BUTTON' }), false)
    assert.equal(isEditableTarget(null), false)
  })
})

describe('applyMediaSession', () => {
  it('skips when Media Session is unavailable', () => {
    assert.equal(applyMediaSession(null, { title: 'Song', playing: true }), false)
  })

  it('writes metadata, artwork and playback state for lock-screen controls', () => {
    const session = {}
    applyMediaSession(session, {
      title: 'Song',
      artist: 'Artist',
      album: 'Groove Salad · Tingla',
      image: 'https://example.com/art.png',
      playing: true,
    })
    assert.equal(session.metadata.title, 'Song')
    assert.equal(session.metadata.artwork[0].src, 'https://example.com/art.png')
    assert.equal(session.playbackState, 'playing')
  })
})
