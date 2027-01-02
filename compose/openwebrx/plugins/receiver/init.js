// OpenWebRX+ receiver plugins. rig_sync talks to the rig-bridge service, which
// Traefik serves as /rig on this page's own address.
(async function () {
	const bridge = location.origin + '/rig';
	window.RIG_SYNC_CONFIG = { name: 'Radio', bridge: bridge };

	// rig_sync hides itself on Tailscale names unless the browser has opted in.
	// Opt in when the bridge accepts this device (Traefik answers 403 when not).
	try {
		const r = await fetch(bridge + '/state', { cache: 'no-store' });
		if (!(r.headers.get('Content-Type') || '').includes('json')) return;
		localStorage.setItem('rig_sync_here', '1');
	} catch (e) {
		return;
	}
	await Plugins.load('rig_sync');
	Plugins.load('rig_mute'); // adds its checkbox to rig_sync's panel
})();
