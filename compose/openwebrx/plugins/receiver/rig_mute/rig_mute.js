/*
 * rig_mute - mutes this page's audio while the radio transmits.
 *
 * Asks the rig-bridge for the radio's PTT state. Uses its own gain stage, so the
 * volume slider and mute button keep their settings. If the bridge or the radio
 * stops answering, the audio comes back.
 */
Plugins.rig_mute = Plugins.rig_mute || {};
Plugins.rig_mute.no_css = true;

Plugins.rig_mute.init = function () {
	const BRIDGE = (window.RIG_SYNC_CONFIG || {}).bridge;
	const syncMode = document.getElementById('rig-sync-mode');
	const syncStatus = document.getElementById('rig-sync-status');
	if (!BRIDGE || !syncMode || !syncStatus) return false;

	const POLL_MS = 150;
	const HOLD_MS = 800; // the page's audio runs late: stay muted until our own signal has passed
	const KEY = 'rig_mute';

	const label = document.createElement('label');
	label.style.cssText = 'display:block;margin-top:3px;font-size:12px;cursor:pointer';
	label.innerHTML = '<input type="checkbox" id="rig-mute-on"> Mute when transmitting <b id="rig-mute-tx" style="color:#f55"></b>';
	syncStatus.after(label);
	const box = label.querySelector('input');
	const tx = label.querySelector('b');
	try { box.checked = localStorage.getItem(KEY) !== '0'; } catch (e) { box.checked = true; }
	box.onchange = function () {
		try { localStorage.setItem(KEY, box.checked ? '1' : '0'); } catch (e) {}
	};

	let gate = null;
	function setMuted(on) {
		tx.textContent = on ? 'TX' : '';
		if (!gate) {
			if (!on || !audioEngine || !audioEngine.gainNode) return;
			const ctx = audioEngine.gainNode.context;
			gate = ctx.createGain();
			audioEngine.gainNode.disconnect(ctx.destination);
			audioEngine.gainNode.connect(gate);
			gate.connect(ctx.destination);
		}
		gate.gain.value = on ? 0 : 1;
	}

	let lastTx = -Infinity;
	(async function poll() {
		let ptt = false;
		if (box.checked && syncMode.value !== 'off') {
			try {
				const r = await fetch(BRIDGE + '/ptt', { cache: 'no-store', signal: AbortSignal.timeout(2000) });
				ptt = (await r.json()).ptt === true;
			} catch (e) { /* no answer: treat as receiving */ }
			if (ptt) lastTx = performance.now();
		} else {
			lastTx = -Infinity;
		}
		setMuted(ptt || performance.now() - lastTx < HOLD_MS);
		setTimeout(poll, POLL_MS);
	})();
	return true;
};
