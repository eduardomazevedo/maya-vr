# Maya's Unicorn World

A tiny flying VR game for Quest 2: “Maya is the best!”, five pink fluffy
unicorns dancing on a rainbow, endlessly respawning coins, a coin maze, and an
accessory shop.
Everything is served locally after a one-time bundle download.

## Play online

Open https://eduardomazevedo.github.io/maya-vr/ in the Quest browser or on a
computer. No local server or certificate exception is needed. Game progress
still lasts only for the current page session.

Pushes to `main` run the checks and publish the game with GitHub Actions.
`npm run build` also prepares a standalone `dist/` folder for any static host,
including the A-Frame bundle. Only that folder is deployed; Blender source and
local development certificates are not included in the website.

## Dress-up timer and fashion show

A 25-minute timer starts when the scene loads, at the top of the webpage and
in your VR view. Collect coins, visit the shop, and decorate Maya's unicorn
before it reaches zero. The timer uses elapsed real time, including time spent
in another tab. At zero, you move to the audience beside the pink runway for an
100-second show with **25 contestants total: Maya and 24 rival unicorns**.
Each gets four seconds on the runway. If you are in the maze,
the show takes you out without giving an unfinished-maze reward.

Each round announces one of **21 themes**, including Pink Garden, Lilac Dream,
Peach Picnic, Rainbow Party, Golden Royalty, Cloud Castle, Rose Tea Party,
Glitter Pop Star, Moonlight Magic, Sunset Blossom, Butterfly Ball, and Candy
Ribbon, plus Princess tea party, Pastel fairy garden, Bows and blossoms,
Mint Meadow, Sky Blue Ball, Honey Garden, Mermaid Lagoon, Rose and Mint,
and Golden Fairy.
Themes come from a shuffled deck: see every theme once before any repeat, with
no immediate repeat at the boundary between decks. Refreshing begins a new deck.
The top display and runway show the theme, and the page and runway give a
specific color-and-style hint. The runway floor changes color with the theme.

All 25 unicorns use the same toy fashion rubric out of 100:
cute details (20), matching colors (20), theme fit (50), and matching motifs (10).
These are averages and proportions of item style tags, not points per item.
Theme fit gives up to 25 points for the requested colors and 25 for the requested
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

After the show, a five-minute intermission counts down on the page and in VR.
Dress-up resumes automatically when the break ends. The next show starts 25
minutes after the previous show began (including show time and intermission).
Money and owned items are kept; the old contestants are cleared. The yellow
next-round stand cannot skip the intermission. Refreshing restarts the game.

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
- Easier Coin Maze: a 9-by-9 maze with a 28-step solution and gold trail markers.
  Fly to the green START tile to the right of spawn. Entering any part of the
  maze (even from above) places you at START and enables walking mode. Inside,
  movement stays at corridor height and walls block your path, including physical
  headset movement through walls. Reach the gold EXIT tile to immediately earn
  10 spendable coins. The wallet confirms the prize. Then go through the green
  doorway to resume flying. Standing on the finish tile cannot award twice.
  You can replay by returning to START. X / R leaves
  an unfinished maze without a reward.
- Shop: fly left of spawn to the pink stands. Stand near an accessory and press
  **right A on Quest** or **B on the keyboard** to buy. Crown: $5; wings: $10;
  bow: $3; sunglasses: $4; party hat: $6; rainbow saddle: $8; necklace: $7;
  glitter boots: $9; flower crown: $12; superhero cape: $11; headphones: $8;
  rainbow tail bow: $4; Love potion: $2; Cloud potion: $3; Sunshine potion: $4.
  There are **51 items**, including matching rose, lilac, peach, mint, sky-blue,
  and honey-gold sets:
  tiaras, bows, fairy wings, flower crowns, pearls, glitter boots, tail ribbons,
  a picnic saddle, a princess cape, and two more potions. Prices appear on stands.
  Mint, sky-blue, and honey-gold each have a tiara ($5), wings ($7), bow ($3),
  flower crown ($5), pearls ($4), and potion ($3).
  Explore all eighteen rows, including the free reset and next-round stands.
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

The server exposes only the HTML page, game/polish scripts, and A-Frame bundle; it does not serve
project files or certificate keys. Stop it with Ctrl+C.

## Checks

`npm test` checks coin awards and respawning, wallet totals, maze rewards and
wall blocking, maze solvability and difficulty, shop purchases, accessory reset
and free re-equipping, flight controls, stopping, bounds,
returning home, and Quest input handling with simulated inputs. Rendering and
physical controller behavior still need a browser/headset check.

Fashion checks cover the 25-minute countdown in both displays, automatic show
entry, decorated opponents, all three rankings and prizes, preventing duplicate
payouts, locked show outfits, spending the winnings, starting the next round,
coordination and theme scoring, equal judging, varied rival outfits, and fair ties.
Theme checks verify complete non-repeating cycles, no consecutive duplicates,
announced palette/motif scoring, and matching shop items for every theme.

## Visuals and Quest performance

Maya, the five rainbow dancers, and all fashion contestants use the unicorn
from the standalone Blender studio. The local `/models/unicorn.glb` export is
about 1.5 MB with 41,000 triangles and 13 material groups. All instances share
geometry, textures, and materials. The chestnut coat color is baked at 1024 pixels;
the rainbow groom is simplified and uses browser materials. Blender's procedural
bump and Cycles hair shading remain in the studio scene.

Unicorns start in six different palettes: Chestnut Sunset, Pearl Rainbow, Rose
Garden, Lilac Dream, Blue Lagoon, and Mint Meadow. Each holds its colors for
20 seconds, then blends into the next palette over four seconds. Their rainbow
manes and tails change with the coat. Coat shading and the darker muzzle are
preserved. Only the changing materials are copied per unicorn; geometry and
textures remain shared. These colors are decorative and do not change outfit
judging or theme scores.

Regenerate the game asset after changing the saved Blender scene with:

```sh
blender --background --python unicorn_studio/export_game.py
```

The studio source is preserved. Classic unicorn geometry appears while the
asset loads, and remains as a fallback if it cannot load. The welcome note
reports model loading status. **Restart the server after this update** to enable
the new model and script routes, then refresh the browser.

The scene uses warm directional and hemisphere light, filmic tone mapping,
procedural daylight and grass textures, a metallic horn, eye highlights, and
soft contact shadows. No remote images, models, or global installs are needed.
These are lightweight visual improvements to the existing toy models.

Quest 2 supports up to 120 Hz, not 125. On VR entry the app requests the highest
browser-advertised rate at or below 120 Hz, falling back if a request is rejected.
An older browser without this API keeps its default rate. Optional compositor
foveation reduces resolution at the edges of the view. Actual sustained FPS
must be measured on the headset; these changes do not guarantee 120 FPS.

The readout on the page and in VR shows measured **app callback FPS** separately
from the requested refresh target. It is an estimate of application cadence,
not a GPU benchmark or a measurement of compositor-generated frames.

Distant shop rows are hidden beyond 14 meters. Only three show contestants render
at a time. Sign textures use a quarter of their former pixels, and repeated
primitive models use fewer segments. Contact shadows avoid dynamic shadow maps.

After updating from an older version, **restart `npm run dev`** so that the server
recognizes the new `/polish.js` route, then refresh the Quest page.

Frame-rate API and FPS-readout behavior are covered by simulated tests. Visual
appearance, real device performance, and thermal behavior require a Quest check.

## Unicorn neighborhood

Fly behind spawn toward the cottages at positive Z. Maya’s home has a gold
upgrade stand by the front door. Press right A / keyboard B nearby to enlarge
it: Little Cottage → Cozy Home ($10) → Garden Villa ($25) → Grand Manor ($50) →
Rainbow Palace ($100). Each upgrade expands the interior and adds a tower.
The open doorway lets you explore inside. These purchases use the same pretend
wallet as the shop. Upgrades persist across fashion rounds; refreshing resets them.

Cupcake, Starlight, Minty, and Sunny live next door. Approach a neighbor and press
A / B to cycle through their conversations. Their lines appear on a nearby board
and in your wallet display. Conversations are scripted and do not award coins.

Visit **HOME DECOR**, to the right of the neighborhood at X=18–24, Z=8–14.
Each stand uses right A / keyboard B. Wall paint, roof paint, and bed covers are
free: cycle through Rose, Lilac, Mint, Sky, Honey, and Pearl independently.
Beds include a frame, mattress, pillow, and headboard.

Buy bookshelves ($6), a sofa ($8), rug ($3), lamp ($4), potted flowers ($2), or
tea table ($5). Purchases place furniture inside Maya's home. Use the same
stand again to put a piece away, then again to replace it free. Stands show
whether each piece is placed or owned. House expansions keep your colors and
furnishings. All home customization lasts for the current play session and
resets on refresh, like coins and accessories.

Shows first begin 25 minutes after loading and then every 25 minutes from the
previous show's start. The five-minute post-show intermission is included in
that interval. Shopping, home upgrades, and conversations pause during the show.
