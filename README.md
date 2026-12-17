# Clawback

[**▶ Play now in your browser**](https://alexdevmotion.github.io/clawback/)

[**Download the offline game**](https://github.com/alexdevmotion/clawback/releases/latest/download/Clawback.html) · [Watch gameplay](https://github.com/alexdevmotion/clawback/releases/latest/download/Clawback.mp4)

![The chairman counts his cash above a flooded city.](docs/cover.webp)

**A hostile takeover at high tide.** The chairman of Blue Chip has sold the seawall. Your colleagues at Shell & Co. are knee-deep in seawater, and the board calls it a waterfront upgrade.

Clawback is a 3v3 turn-based comedy for one or two players. Scuttle along office roofs, catch the wind with a golden parachute, and put the rival board out of business. The ground stays broken and the ocean keeps rising.

## Play

Download **Clawback.html** and open it directly in Chrome. The game runs offline.

- **Story mode** follows the seawall sale from the financial district to a private beach and a midnight shareholders’ vote. Win a chapter to unlock the next one. Chapter one shows the predicted flight path all the way to impact.
- **Quick match** pits you against an Intern, Manager or CEO. Choose a venue and optionally shuffle the terrain, switch off the clock or enable the full trajectory.
- **Pass & play** lets two people take turns on the same screen. Shell & Co. goes first. Blue Chip gets its own supplies and the same controls.

**First turn** — Find the crab with the yellow arrow. Drag anywhere on the board to set direction and power. The farther you drag from that crab, the harder the toss. Release the pointer to keep your aim, then tap **Toss!** or press **Space**. You can also hold the button to charge and release it at the right moment. Dragging the power bar fine-tunes the throw without changing the angle.

The arrows under **Wind** show which way your paperwork will drift. Each crab starts with 100 HP. Hitting water ends its shift immediately, even at full health. You get a short window to retreat after tossing. Every six turns the sea rises, and the increases grow larger each round. Grab a fresh coffee to recover 24 HP.

![Pinch lines up a toss across the rooftops in Tax Haven.](docs/tax-haven.webp)

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move and steer in the air | A / D | Left stick |
| Jump, then open the parachute | W, then W again | X, then X again |
| Backflip | Q or Shift + W | Y |
| Adjust elevation | ↑ / ↓ | Right stick or D-pad vertically |
| Adjust power | ← / → | Right stick or D-pad horizontally |
| Face the other way | F | B |
| Choose a tool | 1–6, E or Tab to cycle | Right bumper |
| Toss or charge | Space | A |
| Field guide | H | Left bumper |
| Pause or resume | Escape or P | Start |
| Toggle sound | M | Back |
| Navigate menus | Arrow keys or Tab, Enter to confirm | Either stick or D-pad, A to confirm |

On a touchscreen, use landscape orientation. Hold either direction and tap jump with another finger. Tap jump again while airborne to open the canopy. Full trajectory and low motion are also available from the pause menu.

## The supply cupboard

| Tool | Per team | What it does |
| --- | ---: | --- |
| Pink Slip | Unlimited | A precise paper plane that makes a small crater. |
| Stock Split | 2 | Divides into three at the top of its arc. |
| Write-off | 2 | A heavy stamp with a wide crater and strong knockback. |
| Paid Leave | 1 | Relocates your crab to dry ground and restores up to 35 HP. Aim for a clear landing. |
| Deadline | 3 | Bounces for 2.8 seconds before going off. |
| Bridge Loan | 1 | Builds a temporary platform within reach. You keep your turn, and the platform can be destroyed. |

Story unlocks, sound, trajectory assistance and reduced motion are saved in the current browser when local storage is available. The current match stays in memory. Switching away from a match pauses it. Music, voices and effects are synthesized locally after interaction.

## Run from source

Use Node.js 20 or newer. The game itself has no runtime packages or external asset requests.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:4173). Set `PORT` to change the loopback port. The source entry point uses ES modules and needs to be served over HTTP.

| Command | Result |
| --- | --- |
| `npm run build` | Creates `dist/Clawback.html` with art, music, controls and fonts embedded. Open the file directly to play offline. |
| `npm test` | Runs deterministic simulation, AI, controls, campaign, controller and recovery checks. |
| `npm run render` | Draws visual checkpoints with the real Canvas renderer into `artifacts/`. |

The simulation in [model.js](src/model.js) uses fixed 120 Hz steps and a destructible occupancy mask. [bot.js](src/bot.js) evaluates possible tosses with the same flight code as the trajectory guide. [game.js](src/game.js) handles input, checkpoints and scene changes. The skyline, rooftops, active cast, tools and effects are drawn in Canvas. The cover and story panels are documented in [Story illustrations](docs/illustrations.md).

### Fonts

The offline build includes the original license notices for [Luckiest Guy](assets/luckiestguy-license.txt), [Lilita One](assets/lilitaone-license.txt), [Barlow](assets/barlow-license.txt) and [Barlow Condensed](assets/barlowcondensed-license.txt). The typefaces are from the [Google Fonts collection](https://github.com/google/fonts).
