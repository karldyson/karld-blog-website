// "Keep the screen awake" switch for recipe pages (Screen Wake Lock API).
// Needs HTTPS or localhost. Elsewhere navigator.wakeLock is missing and the
// switch stays hidden.
(function () {
	"use strict";

	const panel = document.getElementById("wake-lock");
	const toggle = document.getElementById("wake-lock-toggle");
	const status = document.getElementById("wake-lock-status");

	if (!panel || !toggle || !status || !("wakeLock" in navigator)) return;

	let lock = null;
	let pending = false;

	async function acquire() {
		if (lock || pending || !toggle.checked || document.visibilityState !== "visible") return;

		pending = true;
		try {
			const acquired = await navigator.wakeLock.request("screen");
			if (!toggle.checked) {
				// Switched off while the request was in progress
				await acquired.release();
				return;
			}
			lock = acquired;
			status.textContent = "On";
			acquired.addEventListener("release", function () {
				if (lock === acquired) lock = null;
				// The browser can drop the lock itself, e.g. on low battery.
				// If the page is only hidden, it is requested again on return.
				if (toggle.checked && document.visibilityState === "visible") {
					toggle.checked = false;
					status.textContent = "Turned off by the browser";
				}
			});
		} catch (err) {
			// Hidden mid-request: stay switched on and retry on return
			if (document.visibilityState !== "visible") return;
			toggle.checked = false;
			status.textContent = "Not allowed by the browser. Is low power mode on?";
		} finally {
			pending = false;
		}
	}

	toggle.addEventListener("change", async function () {
		status.textContent = "";
		if (toggle.checked) {
			await acquire();
		} else if (lock) {
			const held = lock;
			lock = null;
			await held.release();
		}
	});

	// The browser releases the lock whenever the page is hidden
	document.addEventListener("visibilitychange", acquire);

	panel.hidden = false;
})();
