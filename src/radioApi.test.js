import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterStations,
  isStationId,
  mapHistory,
  mapNowPlaying,
  neighborStation,
  parseCatalog,
  resolveStation,
  songsFromPayload,
  streamUrlFor,
  topGenres,
} from './radioApi.js'

const songsPayload = {
  songs: [
    { title: 'Chinese Radio', artist: 'Puff Dragon', date: '1792839211' },
    { title: 'Esperanza', artist: 'Digital Project', date: '1792838939' },
    { title: 'Arise', artist: 'Thomas Lemmer', date: '1792837844' },
  ],
}

const catalogPayload = {
  channels: [
    { id: 'dronezone', title: 'Drone Zone', genre: 'ambient|space', listeners: '900', description: 'Atmospheric textures' },
    { id: 'groovesalad', title: 'Groove Salad', genre: 'ambient|electronic', listeners: '1716', largeimage: 'gs.png' },
    { id: 'metal', title: 'Metal Detector', genre: 'metal', listeners: '120' },
    { id: '../evil', title: 'Bad id' },
  ],
}

describe('songs mapping', () => {
  it('reads the songs list from the station payload', () => {
    assert.equal(songsFromPayload(songsPayload).length, 3)
    assert.equal(songsFromPayload({}).length, 0)
  })

  it('labels the second song as the previous track, since SomaFM lists newest first', () => {
    assert.deepEqual(mapNowPlaying(songsFromPayload(songsPayload)), {
      now: 'Puff Dragon — Chinese Radio',
      previous: 'Digital Project — Esperanza',
      artist: 'Puff Dragon',
      title: 'Chinese Radio',
    })
  })

  it('returns null when nothing is on air', () => {
    assert.equal(mapNowPlaying([]), null)
  })

  it('keeps timestamps in history', () => {
    const history = mapHistory(songsFromPayload(songsPayload))
    assert.equal(history.length, 3)
    assert.deepEqual(history[0], { title: 'Puff Dragon — Chinese Radio', date: 1792839211 })
  })
})

describe('catalog', () => {
  const catalog = parseCatalog(catalogPayload)

  it('drops invalid ids and sorts by listeners', () => {
    assert.deepEqual(catalog.map((s) => s.id), ['groovesalad', 'dronezone', 'metal'])
    assert.equal(catalog[0].streamUrl, streamUrlFor('groovesalad'))
    assert.deepEqual(catalog[0].genres, ['ambient', 'electronic'])
    assert.equal(catalog[0].listeners, 1716)
  })

  it('validates station ids from URLs and storage', () => {
    assert.equal(isStationId('groovesalad'), true)
    assert.equal(isStationId('../evil'), false)
    assert.equal(isStationId(null), false)
  })

  it('resolves a requested station, falling back to the default when unknown', () => {
    assert.equal(resolveStation(catalog, 'metal').id, 'metal')
    assert.equal(resolveStation(catalog, 'missing').id, 'groovesalad')
  })

  it('builds a playable placeholder before the catalog has loaded', () => {
    const station = resolveStation([], 'dronezone')
    assert.equal(station.id, 'dronezone')
    assert.equal(station.streamUrl, streamUrlFor('dronezone'))
    assert.equal(resolveStation([], '../evil').id, 'groovesalad')
  })

  it('ranks genres by how many stations use them', () => {
    assert.deepEqual(topGenres(catalog, 2), ['ambient', 'electronic'])
  })

  it('filters by search text, genre and favorites', () => {
    assert.deepEqual(filterStations(catalog, { query: 'atmos' }).map((s) => s.id), ['dronezone'])
    assert.deepEqual(filterStations(catalog, { genre: 'metal' }).map((s) => s.id), ['metal'])
    assert.deepEqual(filterStations(catalog, { favorites: ['metal', 'dronezone'] }).map((s) => s.id), [
      'dronezone',
      'metal',
    ])
  })

  it('wraps around when stepping between stations', () => {
    assert.equal(neighborStation(catalog, 'metal', 1).id, 'groovesalad')
    assert.equal(neighborStation(catalog, 'groovesalad', -1).id, 'metal')
    assert.equal(neighborStation([], 'x', 1), null)
  })
})
