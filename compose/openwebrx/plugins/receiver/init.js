// OpenWebRX+ receiver plugins. rig_sync talks to the rig-bridge service in
// this stack, on the same address the page was opened with.
(async function () {
	const bridge = 'http://' + location.hostname + ':8075';
	window.RIG_SYNC_CONFIG = { name: 'QMX+', bridge: bridge };

	// rig_sync hides itself on Tailscale names and addresses unless the browser
	// has opted in. Opt in when the bridge accepts this device (403 = it doesn't).
	try {
		const r = await fetch(bridge + '/state', { cache: 'no-store' });
		if (r.status === 403) return;
		localStorage.setItem('rig_sync_here', '1');
	} catch (e) {
		return; // no bridge here, or not allowed to use it
	}
	Plugins.load('rig_sync');
})();
