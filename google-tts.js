// Google Text-to-Speech API implementation

function isSsmlTtsInput(text) {
    return /^\s*<speak[\s>]/i.test(String(text).trim());
}

/** Browser SpeechSynthesis cannot use SSML — extract visible word(s). */
function stripSsmlToPlain(text) {
    if (!isSsmlTtsInput(text)) return text;
    return String(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// Saved clips (public/audio/study/) sit next to this script, so the folder follows the site's base path.
const STUDY_AUDIO_BASE = (() => {
    try {
        const src = document.currentScript && document.currentScript.src;
        if (src) return new URL('audio/study/', src).href;
    } catch (e) {
        // Fall through to the page's own origin.
    }
    return `${location.origin}${location.pathname.startsWith('/practice') ? '/practice' : ''}/audio/study/`;
})();

// How long to wait for Google before using the phone's own voice.
const GOOGLE_TTS_TIMEOUT_MS = 2000;
const CLIP_INDEX_TIMEOUT_MS = 3000;
const CLIP_INDEX_RETRY_MS = 30000;

class GoogleTTSManager {
    constructor() {
        this.apiKey = '';
        this.voice = 'en-US-Neural2-D';
        this.audioCache = {};
        this.isPlaying = false;
        this.isInitialized = false;

        // Saved clips: hash -> file name, loaded once (see getClipIndex).
        this.clipIndex = null;
        this.clipIndexPromise = null;
        this.clipIndexFailedAt = 0;

        // Detect iOS and Android devices
        this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        this.isAndroid = /Android/.test(navigator.userAgent);
        this.isMobile = this.isIOS || this.isAndroid;

        // Initialize browser TTS as fallback
        this.browserTTS = {
            isSpeechSupported: 'speechSynthesis' in window,
            voices: [],
            defaultVoice: null,

            init: function () {
                if (this.isSpeechSupported) {
                    this.loadVoices();

                    if (speechSynthesis.onvoiceschanged !== undefined) {
                        speechSynthesis.onvoiceschanged = this.loadVoices.bind(this);
                    }
                }
            },

            loadVoices: function () {
                this.voices = speechSynthesis.getVoices();
                this.defaultVoice = this.voices.find(voice =>
                    voice.lang.includes('en') && voice.localService
                ) || this.voices[0];
            },

            speak: function (text, rate = 0.9) {
                if (!this.isSpeechSupported) return;

                // Cancel previous utterance to prevent overlap
                window.speechSynthesis.cancel();

                const utterance = new SpeechSynthesisUtterance(text);
                utterance.voice = this.defaultVoice;
                utterance.rate = rate;
                utterance.volume = 1;

                if (window.googleTTS && typeof window.googleTTS === 'object') {
                    window.googleTTS.browserUtterance = utterance;
                }

                window.speechSynthesis.speak(utterance);

                return utterance;
            }
        };

        // Initialize browser TTS as fallback
        this.browserTTS.init();

        // Centralize audio management
        this.currentAudio = null;
        this.browserUtterance = null;

        // Persistent Audio element for iOS PWA compatibility.
        // Once "unlocked" by a user gesture .play(), iOS allows subsequent
        // programmatic .play() calls on the same element.
        this.persistentAudio = null;

        // Reference to the resolve callback of the currently pending
        // playAudioFromBase64 promise.  stop() uses this to settle the
        // promise immediately — pause() alone does not fire onended/onerror,
        // which would leave the promise (and the audio queue) hanging.
        this._pendingPlaybackResolve = null;

        // Goes up each time stop() is called, so words still loading at that
        // moment can tell they are no longer wanted.
        this._stopCount = 0;
    }

    /**
     * Warm the iOS audio session by playing a silent MP3 on the persistent
     * Audio element. Must be called from a user gesture (touchstart/click)
     * so iOS "unlocks" the element for subsequent programmatic .play() calls.
     *
     * On iOS PWA, after ~10s of silence the OS suspends the audio session.
     * Because we reuse the same Audio element, re-unlocking it here from a
     * gesture re-activates the session for the queued TTS that follows.
     */
    warmAudioSession() {
        try {
            if (this.isPlaying) return;

            if (!this.persistentAudio) {
                this.persistentAudio = new Audio();
            }

            // Minimal valid silent MP3 frame (~0ms duration).
            // Playing this from a user gesture "unlocks" the element on iOS.
            const silentMp3 = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRBqmAAAAAAD/+1DEAAAHAALX9AAAI0wYt/0QABAABMiAAEBwfBAEP/BDv/woSf8oCAIf/gh38EP/0JN/+UBAEAQdf/Bd/5QEP/lAQ7/6En/ygIAgCH/+D/8EFAQBAEAQBAEAQBA//tQxBAABkADb/AAAAHcAN//oAACAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQAAANIAAAAQ==';
            this.persistentAudio.src = silentMp3;
            const p = this.persistentAudio.play();
            if (p !== undefined) {
                p.catch(() => {
                    // Best-effort unlock — ignore errors
                });
            }
        } catch (e) {
            // Ignore errors — this is a best-effort keep-alive
        }
    }

    // Stop any ongoing speech
    stop() {
        this._stopCount += 1;
        this._stopPlayback();
    }

    // Silence what is playing now, without cancelling words that are still loading.
    _stopPlayback() {
        this.isPlaying = false;

        if (this.persistentAudio) {
            // Remove event handlers BEFORE pausing so they don't fire spuriously
            this.persistentAudio.onended = null;
            this.persistentAudio.onerror = null;
            this.persistentAudio.pause();
            this.persistentAudio.currentTime = 0;
            // Do NOT clear src or null the element — it must stay "unlocked" on iOS
        }

        // Settle any pending playAudioFromBase64 promise so the audio queue
        // doesn't hang waiting for onended that will never fire.
        if (this._pendingPlaybackResolve) {
            this._pendingPlaybackResolve();
            this._pendingPlaybackResolve = null;
        }

        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
    }

    // Preload and initialize Google TTS
    async preInit() {
        if (this.apiKey && !this.isInitialized) {
            try {
                await this.synthesizeSpeech('hello', true);
                this.isInitialized = true;
                return true;
            } catch (error) {
                console.warn('Google TTS pre-initialization failed:', error);
                return false;
            }
        }
        return this.isInitialized;
    }

    // Set API key
    setApiKey(key) {
        this.apiKey = key;

        if (key.startsWith('__GOOGLE_TTS_API_KEY__')) {
            console.error('API key is still the placeholder. Build process did not replace it.');
        } else if (key.startsWith('AIza')) {
            setTimeout(() => this.preInit(), 500);
        } else {
            console.warn('API key format is unusual (does not start with AIza)');
        }
    }

    // Set voice
    setVoice(voice) {
        this.voice = voice;
    }

    // Play audio using the persistent Audio element (reused for iOS compatibility).
    // On iOS, reusing the same element that was "unlocked" by a user gesture allows
    // programmatic .play() calls even after the audio session has been suspended.
    // Plays at normal speed. Slow speech comes from Google's speakingRate
    // (see speakSlow), which sounds clearer than stretching the audio.
    playAudioFromBase64(base64Data, rate = 1) {
        return new Promise((resolve, reject) => {
            try {
                // Stop any current playback on the persistent element and resolve pending promises
                this._stopPlayback();

                // Ensure persistent element exists (fallback if warmAudioSession
                // was never called, e.g., on desktop or first load)
                if (!this.persistentAudio) {
                    this.persistentAudio = new Audio();
                }

                const audio = this.persistentAudio;
                this.currentAudio = audio;

                // Clear old handlers before attaching new ones
                audio.onended = null;
                audio.onerror = null;

                // Helper that settles this promise exactly once.
                let settled = false;
                const settle = (fn) => {
                    if (settled) return;
                    settled = true;
                    this._pendingPlaybackResolve = null;
                    fn();
                };

                // Allow stop() to resolve this promise externally.
                this._pendingPlaybackResolve = () => settle(resolve);

                const audioSrc = `data:audio/mp3;base64,${base64Data}`;

                audio.onended = () => {
                    this.isPlaying = false;
                    settle(resolve);
                };

                audio.onerror = (error) => {
                    // If isPlaying is already false, this was an intentional stop
                    if (this.isPlaying) {
                        this.isPlaying = false;
                        settle(() => reject(error));
                    } else {
                        settle(resolve);
                    }
                };

                audio.src = audioSrc;
                // Set the speed after src: loading new audio resets playbackRate.
                audio.preservesPitch = true;
                audio.defaultPlaybackRate = rate;
                audio.playbackRate = rate;
                this.isPlaying = true;

                const playPromise = audio.play();
                if (playPromise !== undefined) {
                    playPromise.catch(error => {
                        if (this.isPlaying) {
                            this.isPlaying = false;
                            settle(() => reject(error));
                        } else {
                            settle(resolve);
                        }
                    });
                }
            } catch (error) {
                this.isPlaying = false;
                this._pendingPlaybackResolve = null;
                reject(error);
            }
        });
    }

    // The list of saved clips. Loaded once; a missing or unreachable index means "no clips".
    // A network failure is tried again after a while, a missing file is not.
    getClipIndex() {
        if (this.clipIndex) return Promise.resolve(this.clipIndex);
        if (this.clipIndexPromise) return this.clipIndexPromise;
        if (this.clipIndexFailedAt && Date.now() - this.clipIndexFailedAt < CLIP_INDEX_RETRY_MS) {
            return Promise.resolve({});
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), CLIP_INDEX_TIMEOUT_MS);
        this.clipIndexPromise = fetch(`${STUDY_AUDIO_BASE}index.json`, { signal: controller.signal })
            .then(response => {
                if (response.status === 404) return {};
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then(index => {
                this.clipIndex = index && typeof index === 'object' && !Array.isArray(index) ? index : {};
                return this.clipIndex;
            })
            .catch(() => {
                this.clipIndexFailedAt = Date.now();
                return {};
            })
            .finally(() => {
                clearTimeout(timer);
                this.clipIndexPromise = null;
            });
        return this.clipIndexPromise;
    }

    // Name of a clip: a hash of the input, whether it is SSML, and the speed.
    // Must match clipHash in question-bank/scripts/generate-study-audio.js.
    async clipHash(text, speakingRate) {
        if (!(window.crypto && window.crypto.subtle)) return null;
        const ssml = isSsmlTtsInput(text);
        const input = ssml ? String(text).trim() : String(text);
        const bytes = new TextEncoder().encode(`${ssml ? 'ssml' : 'text'}|${speakingRate}|${input}`);
        const digest = await window.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(digest).slice(0, 10))
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
    }

    // File name of the saved clip for this text and speed, or null when there is none.
    async findClip(text, speakingRate) {
        try {
            const index = await this.getClipIndex();
            if (!index || Object.keys(index).length === 0) return null;
            const hash = await this.clipHash(text, speakingRate);
            return (hash && index[hash]) || null;
        } catch (error) {
            return null;
        }
    }

    // Fetch a saved clip and return it as base64. The whole file is read before playing, so the
    // audio element never asks for part of a file (which a cached copy would not answer well).
    async loadClipBase64(fileName) {
        const response = await fetch(`${STUDY_AUDIO_BASE}${fileName}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1]);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    }

    // Speak with the phone's or computer's own voice. Settles when the speech ends.
    speakWithBrowserVoice(text, speakingRate) {
        return new Promise((resolve, reject) => {
            const utterance = this.browserTTS.speak(stripSsmlToPlain(text), speakingRate);
            if (!utterance) {
                resolve();
                return;
            }
            utterance.onend = () => resolve();
            utterance.onerror = (event) => {
                // Stopped on purpose (Next, or another word touched). Not a failure:
                // rejecting here would make the caller say the old words again.
                if (event.error === 'interrupted' || event.error === 'canceled') resolve();
                else reject(new Error(`Browser TTS error: ${event.error}`));
            };
        });
    }

    // Call Google Text-to-Speech API
    // `speakingRate` is Google's speed (0.9 is the app's normal). Each speed is
    // cached separately so normal and slow audio don't overwrite each other.
    async synthesizeSpeech(text, isPreInit = false, speakingRate = 0.9) {
        const cacheKey = speakingRate === 0.9 ? text : `${text}@@rate=${speakingRate}`;
        // True once stop() was called after this request (Next, another word touched):
        // the learner has moved on, so these words must not start late.
        const stopCount = this._stopCount;
        const wasStopped = () => !isPreInit && this._stopCount !== stopCount;

        // A saved clip needs no network and no API key.
        const clipFile = await this.findClip(text, speakingRate);
        if (wasStopped()) return true;
        if (clipFile) {
            // Preloading only warms Google's audio, so a saved clip has nothing to load.
            if (isPreInit) return true;
            try {
                const base64 = await this.loadClipBase64(clipFile);
                if (wasStopped()) return true;
                await this.playAudioFromBase64(base64);
                return true;
            } catch (error) {
                if (wasStopped()) return true;
                console.warn('Saved clip failed, using Google or the phone voice:', error);
            }
        }

        // Check if API key is set
        if (!this.apiKey) {
            console.warn('Google TTS API key not set. Using browser TTS fallback.');
            if (isPreInit) {
                return false;
            }
            return this.speakWithBrowserVoice(text, speakingRate);
        }

        // Check if API key is the placeholder
        if (this.apiKey.startsWith('__GOOGLE_TTS_API_KEY__')) {
            console.error('API key is still the placeholder. Using browser TTS fallback.');
            if (isPreInit) {
                return false;
            }
            return this.speakWithBrowserVoice(text, speakingRate);
        }

        // Check cache first (skip for pre-init)
        if (!isPreInit && this.audioCache[cacheKey]) {
            try {
                await this.playAudioFromBase64(this.audioCache[cacheKey]);
                this.isInitialized = true;
                return true;
            } catch (error) {
                if (wasStopped()) return true;
                console.error('Error playing cached audio:', error);
                // Continue to try fetching fresh audio
            }
        }

        try {
            const trimmed = String(text).trim();
            const requestBody = {
                input: isSsmlTtsInput(text)
                    ? { ssml: trimmed }
                    : { text },
                voice: { languageCode: 'en-US', name: this.voice },
                audioConfig: {
                    audioEncoding: 'MP3',
                    speakingRate
                }
            };

            const apiUrl = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${this.apiKey}`;

            // Without a connection to Google (e.g. in mainland China) the request would hang,
            // so give up quickly and let the phone's own voice answer.
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), GOOGLE_TTS_TIMEOUT_MS);
            let response;
            try {
                response = await fetch(
                    apiUrl,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(requestBody),
                        signal: controller.signal
                    }
                );
            } finally {
                clearTimeout(timer);
            }

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Google TTS API error:', errorText);
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();

            if (!data.audioContent) {
                console.error('No audio content in response');
                throw new Error('No audio content received');
            }

            // Cache the audio content
            this.audioCache[cacheKey] = data.audioContent;
            this.isInitialized = true;

            // For pre-init, don't actually play the audio
            if (isPreInit) {
                return true;
            }

            // Play the audio
            if (wasStopped()) return true;
            await this.playAudioFromBase64(data.audioContent);
            return true;

        } catch (error) {
            if (wasStopped()) return true;
            console.error('Google TTS error:', error);

            if (isPreInit) {
                return false;
            }

            // Fall back to browser TTS
            return this.speakWithBrowserVoice(text, speakingRate);
        }
    }

    // Public method to speak text
    speak(text) {
        return this.synthesizeSpeech(text);
    }

    // Same voice, asked to speak slowly (default 0.6) for pronunciation practice.
    speakSlow(text, speakingRate = 0.6) {
        return this.synthesizeSpeech(text, false, speakingRate);
    }

    // Sanitize text for HTML attributes
    sanitizeForHtml(text) {
        return text.replace(/'/g, "\\'").replace(/"/g, '\\"');
    }

    // Process text to make words clickable for TTS
    processTextToInteractive(text) {
        if (text.includes('{{blank}}')) {
            return text;
        }

        const parts = text.split(/(\s+|[,.!?;:])/g).filter(part => part.length > 0);

        let processedHTML = '';

        parts.forEach(part => {
            if (/^\s+$/.test(part) || /^[,.!?;:]$/.test(part)) {
                processedHTML += part;
            } else {
                const sanitized = this.sanitizeForHtml(part);
                processedHTML += `<span class="word" onclick="googleTTS.speak('${sanitized}')">${part}</span>`;
            }
        });

        return processedHTML;
    }

    // Process a line with a blank
    processLineWithBlank(line) {
        const parts = line.split('{{blank}}');
        const before = this.processTextToInteractive(parts[0]);
        const after = this.processTextToInteractive(parts[1]);

        return before + '<span class="answer-blank" id="answerBlank"></span>' + after;
    }

    // Speak a full line (with pause for blank if needed)
    async speakLine(text) {
        if (!this.isInitialized && this.apiKey) {
            await this.preInit();
        }

        const answerElement = document.getElementById('answerBlank');
        const selectedWord = answerElement ? answerElement.textContent : null;

        if (text.includes('{{blank}}')) {
            const parts = text.split('{{blank}}');
            const beforeBlank = parts[0].trim();
            const afterBlank = parts[1].trim();

            window.speechSynthesis.cancel();

            if (selectedWord) {
                const fullText = beforeBlank + " " + selectedWord + " " + afterBlank;
                return this.speak(fullText);
            } else {
                if (this.isInitialized) {
                    try {
                        await this.synthesizeSpeech(beforeBlank);
                        setTimeout(async () => {
                            await this.synthesizeSpeech(afterBlank);
                        }, 500);
                        return;
                    } catch (error) {
                        console.error("Error speaking parts with Google TTS:", error);
                    }
                }

                const utterance1 = this.browserTTS.speak(beforeBlank);

                if (utterance1) {
                    utterance1.onend = () => {
                        setTimeout(() => {
                            this.browserTTS.speak(afterBlank);
                        }, 500);
                    };
                    utterance1.onerror = (event) => {
                        console.error('SpeechSynthesisUtterance Error (Part 1):', event.error);
                    };
                } else {
                    const fullTextStructure = beforeBlank + " " + afterBlank;
                    return this.speak(fullTextStructure);
                }
                return;
            }
        } else {
            window.speechSynthesis.cancel();
            return this.speak(text);
        }
    }
}

// Initialize Google TTS
const googleTTS = new GoogleTTSManager();
// Assign to window object for global access
window.googleTTS = googleTTS;
