import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import vm from "node:vm"

const source = fs.readFileSync(new URL("../public/google-tts.js", import.meta.url), "utf8")
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

/** The voice script with a pretend browser: the device voice, audio element, and network. */
function loadVoice({ apiKey = "", fetchAudio } = {}) {
  const spoken = []
  const played = []
  let current = null
  const speechSynthesis = {
    getVoices: () => [{ lang: "en-US", localService: true }],
    speak(utterance) {
      current = utterance
      spoken.push(utterance.text)
    },
    // Browsers report a stopped voice as an "interrupted" error.
    cancel() {
      const stopped = current
      current = null
      if (stopped) setTimeout(() => stopped.onerror?.({ error: "interrupted" }), 0)
    },
  }
  const quiet = { log() {}, warn() {}, error() {}, info() {}, debug() {} }
  const location = { hostname: "localhost", pathname: "/", search: "" }
  const window = { speechSynthesis, addEventListener() {}, location }
  const context = vm.createContext({
    window,
    location,
    navigator: { userAgent: "test" },
    speechSynthesis,
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text
      }
    },
    Audio: class {
      play() {
        played.push(this.src)
        return Promise.resolve()
      }
      pause() {}
    },
    document: { addEventListener() {}, readyState: "complete" },
    localStorage: { getItem: () => null, setItem() {} },
    fetch: async (url) =>
      String(url).includes("texttospeech") ? fetchAudio() : { ok: false, status: 404, json: async () => ({}), text: async () => "" },
    console: quiet,
    setTimeout,
    clearTimeout,
    AbortController,
    TextEncoder,
    URL,
  })
  vm.runInContext(source, context)
  const voice = window.googleTTS
  voice.apiKey = apiKey
  return { voice, spoken, played, fail: (error) => current.onerror({ error }), finish: () => current.onend() }
}

test("stopping the device voice counts as finished, not as a failure", async () => {
  const { voice, spoken } = loadVoice()
  const speech = voice.speak("The heel bone.")
  await wait(5)
  assert.deepEqual(spoken, ["The heel bone."])
  voice.stop()
  await speech
  assert.equal(spoken.length, 1)
})

test("a real voice failure is still reported", async () => {
  const { voice, fail } = loadVoice()
  const speech = voice.speak("The heel bone.")
  await wait(5)
  fail("synthesis-failed")
  await assert.rejects(speech, /synthesis-failed/)
})

test("words stopped before the voice starts are never spoken", async () => {
  const { voice, spoken } = loadVoice()
  const speech = voice.speak("Old card.")
  voice.stop()
  await speech
  assert.deepEqual(spoken, [])

  const next = voice.speak("New card.")
  await wait(5)
  assert.deepEqual(spoken, ["New card."])
  voice.stop()
  await next
})

test("Google audio that arrives after a stop is not played, and new words still are", async () => {
  const reply = async () => {
    await wait(20)
    return { ok: true, status: 200, json: async () => ({ audioContent: "AAAA" }) }
  }
  const { voice, spoken, played } = loadVoice({ apiKey: "test", fetchAudio: reply })
  const old = voice.speak("Old card.")
  await wait(5)
  voice.stop()
  const next = voice.speak("New card.")
  await old
  await wait(40)
  assert.equal(played.length, 1)
  assert.deepEqual(spoken, [])
  voice.stop()
  await next
})
