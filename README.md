# Maya's Unicorn World

A tiny stationary VR scene for Quest 2: “Maya is the best!”, a toy unicorn,
and a few floating sparkles. No controllers or walking required. On desktop,
drag to look around. Everything is served locally after a one-time bundle download.

## Start

Requires Node 22+ and OpenSSL. No global installs or npm dependencies.

```sh
npm run dev
```

On the first run, the server downloads the prebuilt A-Frame 1.8.0 browser bundle
from `https://aframe.io/releases/1.8.0/aframe.min.js` into `.vendor/`.
This avoids A-Frame's npm dependency tree and its Git-based font dependency;
no change to npm security settings is needed. Later starts use the local copy
and do not require internet. The scene draws text locally without font downloads.

Keep the terminal open. It prints an address such as `https://192.168.1.42:8443`.
Connect the Quest and computer to the same Wi-Fi, then type that address into
the Quest browser. If macOS asks, allow Node to accept local network connections.
Guest networks or Wi-Fi client isolation can prevent devices reaching each other.

## HTTPS and entering VR

The server creates a development-only, self-signed certificate in `.certs/`.
Your browser will warn because it is not signed by a trusted authority. For this
local demo, verify that the address is your computer's address before using the
browser's Advanced / proceed option, if offered. The wording varies by browser.

**A certificate exception does not guarantee WebXR will be enabled.** Look at
the status in the page: it should say “VR is ready!”. Then press the goggles
button in the bottom right, allow VR permission if requested, and look around.
The welcome note hides in VR; exiting VR brings it back.

If the Quest refuses the certificate or the page says HTTPS/VR is unavailable,
the next step is HTTPS with a certificate trusted by the headset (a local CA
must also be trusted on the headset, not just the computer), or an HTTPS tunnel
to this server. A tunnel requires internet and an additional tool and exposes
the demo at a public URL. No tunnel is installed or started by this project.

Use the desktop preview to check the scene while sorting out Quest HTTPS.
Actual immersive VR must be checked in the headset.

## Troubleshooting

- Connection refused: keep `npm run dev` running and use the printed port.
- Timeout: check Wi-Fi, firewall, and that you chose the computer's Wi-Fi IP.
  VPN or virtual adapter addresses may also appear in the terminal.
- Missing scene: restart `npm run dev` and refresh. `/aframe.min.js` must load.
- Address changed: restart the server to regenerate the certificate for new IPs.
- Certificate expired: delete `.certs/` and restart (certificates last 30 days).
- Port busy: run `PORT=8444 npm run dev`.

The server exposes only the HTML page and A-Frame bundle; it does not serve
project files or certificate keys. Stop it with Ctrl+C.
