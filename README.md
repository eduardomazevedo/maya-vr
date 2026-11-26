# Maya's Unicorn World

A tiny flying VR game for Quest 2: “Maya is the best!”, five pink fluffy
unicorns dancing on a rainbow, endlessly respawning coins, a coin maze, and an
accessory shop.
Everything is served locally after a one-time bundle download.

## Dress-up timer and fashion show

A five-minute timer starts when the scene loads, at the top of the webpage and
in your VR view. Collect coins, visit the shop, and decorate Maya's unicorn
before it reaches zero. The timer uses elapsed real time, including time spent
in another tab. At zero, you move to the audience beside the pink runway for an
100-second show with **25 contestants total: Maya and 24 rival unicorns**.
Each gets four seconds on the runway. If you are in the maze,
the show takes you out without giving an unfinished-maze reward.

Each round announces one of **15 themes**, including Pink Garden, Lilac Dream,
Peach Picnic, Rainbow Party, Golden Royalty, Cloud Castle, Rose Tea Party,
Glitter Pop Star, Moonlight Magic, Sunset Blossom, Butterfly Ball, and Candy
Ribbon, plus Princess tea party, Pastel fairy garden, and Bows and blossoms.
Themes come from a shuffled deck: see every theme once before any repeat, with
no immediate repeat at the boundary between decks. Refreshing begins a new deck.
The top display and runway show the theme, and the page and runway give a
specific color-and-style hint. The runway floor changes color with the theme.

All 25 unicorns use the same toy fashion rubric out of 100:
cute details (40), matching colors (30), theme fit (20), and matching motifs (10).
These are averages and proportions of item style tags, not points per item.
Theme fit gives up to 10 points for the requested colors and 10 for the requested
motifs. Pink Garden, for example, favors pink flowers and bows; Lilac Dream
favors purple fairy and princess details. Every theme has matching shop items.
Each extra accessory overlapping the same body area loses 15 points. Neither
item price nor contestant identity earns points; a simple matching look can
beat a large clashing outfit. This is a playful preset scoring system.

Cupcake, Starlight, and 22 more named rivals draw varied looks from the same catalogue. Exact score
ties use a shuffled draw with no preference for Maya. Outfits lock for the show;
shopping and resetting resume after judging. First place wins **30 coins**, second
**20 coins**, and third **10 coins**, paid once into the spendable wallet.
Places 4–25 earn no fashion prize. The board displays the top three, while the
top display and page also show Maya's rank out of 25 and score breakdown.
Only the walker and next two entrants are visible during the show; afterward,
the three winners pose together. This limits rendering work on Quest 2.

Cute wearable potions are permanent decorations for this session: Love potion
($2), Cloud potion ($3), and Sunshine potion ($4). Each adds a colorful bottle and
floating-bubble decoration to your unicorn. They can be reset and re-equipped
for free like other purchased accessories.

After the show, visit the yellow **Next fashion round** stand (last shop row)
and use right A / keyboard B to start another five minutes. Money and owned items
are kept; the old show contestants are cleared. Refreshing restarts the entire game.

## Playing

- Quest: left thumbstick moves where you look (look up to fly upward).
  Right thumbstick up/down raises/lowers you; left/right turns in 30-degree steps.
  Left X returns you to the start. Use the controllers rather than hand tracking.
- Desktop: drag to look; WASD or arrows fly; E rises; Q descends; R returns home.
- Release the controls to stop immediately. Fly through a gold coin to collect it.
  Each coin gives **$1 of pretend Maya money**, shown in your view and on the page.
  Coins return after five seconds once you move away, so you can keep collecting.
  Refresh the page to restart; money and accessories last for this play session
  and have no real-world value. Returning home keeps your money and accessories.
- Hard Coin Maze: a 21-by-21 labyrinth with 12 dead ends and a 160-step solution.
  Fly to the green START tile to the right of spawn. Entering any part of the
  maze (even from above) places you at START and enables walking mode. Inside,
  movement stays at corridor height and walls block your path, including physical
  headset movement through walls. Reach the gold EXIT tile to immediately earn
  10 spendable coins. The wallet confirms the prize. Then go through the green
  doorway to resume flying. Standing on the finish tile cannot award twice.
  The maze remains 21 by 21. You can replay by returning to START. X / R leaves
  an unfinished maze without a reward.
- Shop: fly left of spawn to the pink stands. Stand near an accessory and press
  **right A on Quest** or **B on the keyboard** to buy. Crown: $5; wings: $10;
  bow: $3; sunglasses: $4; party hat: $6; rainbow saddle: $8; necklace: $7;
  glitter boots: $9; flower crown: $12; superhero cape: $11; headphones: $8;
  rainbow tail bow: $4; Love potion: $2; Cloud potion: $3; Sunshine potion: $4.
  There are **33 items**, including 18 extra rose, lilac, and peach variants:
  tiaras, bows, fairy wings, flower crowns, pearls, glitter boots, tail ribbons,
  a picnic saddle, a princess cape, and two more potions. Prices appear on stands.
  Explore all twelve rows, including the free reset and next-round stands.
  Purchases appear on Maya's
  shop unicorn and all five rainbow unicorns. Purchases cannot overdraw your wallet.
  Press A / B on an equipped item to take it off without a refund; owned items
  can always be re-equipped for free. This lets you edit a coordinated outfit.
- Reset unicorn: use the green FREE reset stand in the shop's last row with the
  same A / B control. It removes all worn accessories, keeping your money and
  purchases. Return to any owned accessory's stand to equip it again for free.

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

The server exposes only the HTML page, game script, and A-Frame bundle; it does not serve
project files or certificate keys. Stop it with Ctrl+C.

## Checks

`npm test` checks coin awards and respawning, wallet totals, maze rewards and
wall blocking, maze solvability and difficulty, shop purchases, accessory reset
and free re-equipping, flight controls, stopping, bounds,
returning home, and Quest input handling with simulated inputs. Rendering and
physical controller behavior still need a browser/headset check.

Fashion checks cover the five-minute countdown in both displays, automatic show
entry, decorated opponents, all three rankings and prizes, preventing duplicate
payouts, locked show outfits, spending the winnings, starting the next round,
coordination and theme scoring, equal judging, varied rival outfits, and fair ties.
Theme checks verify complete non-repeating cycles, no consecutive duplicates,
announced palette/motif scoring, and matching shop items for every theme.
