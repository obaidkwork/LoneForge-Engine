# Stillwarm workflow check and offline export

Stillwarm: Service Bay is a one-scene QA project with original placeholder graphics, built-in top-down movement, a relay, a locked airlock, extraction, and restart. The project uses native Event Sheet instructions rather than embedded JavaScript.

On Obaid-VM, the released Windows preview opened the Scene Editor and Event Sheet, passed a complete Preview playthrough, saved, and reopened. An HTML5 build exported and played from localhost with external access blocked. The runner was stopped by the locked wall, could not open the door remotely, opened it from the relay, reached the exit, and restarted.

That export nevertheless attempted to reach upstream GDevelop session analytics; the test blocked it. LoneForge removes the session startup timer, analytics transport, hit listeners, and tracking ID generation and storage from the exported game runtime. Legacy metrics hooks remain as no-ops so imported events can still load. The fix does not block requests that a project explicitly makes through its own networking instructions or online extensions.

The same project was re-exported with the patched runtime. A full browser playthrough observed zero non-local requests. The test also explicitly enabled the legacy metrics hook and attempted a session hit; no session ID, player ID, or tracking-storage entry was created.

Regression smoke check after a normal GDJS build: run node GDJS/tests/loneforge-no-session-analytics.cjs. Alternatively pass the path to a packaged GDJS/Runtime/runtimegame.js as its first argument.
