# Microphone capture and connector selection

The live acoustic lab selects the registered browser-microphone/Web Audio connector when live capture is requested and the browser exposes microphone capture in a secure context. The browser and operating system choose the current default input device. After permission is granted, the lab reports the input label and negotiated input and analysis rates; it does not retain a hardware device identifier.

The Start button is the required user gesture. The lab creates and resumes its `AudioContext` before waiting for the microphone permission prompt, which avoids leaving some mobile Safari audio contexts suspended after permission resolves. The analyser also feeds a zero-gain output path so the Web Audio graph remains active without playing microphone audio through the speakers.

Raw-input processing controls are preferences rather than mandatory constraints. The browser may apply echo cancellation, noise suppression, or automatic gain control when the device does not support the requested raw path; the active track settings are reported in the capture status. A microphone is uncalibrated, and negotiated sample rate does not prove its physical frequency response.

Local recordings and imported audio remain local by default. The app never silently reconnects after interruption. If no live connector is available, it reports that state; supported audio files use the separate local audio-file analyzer. Microphone access still depends on browser permission, a secure page, an enabled input, and the browser/OS default-device setting.
