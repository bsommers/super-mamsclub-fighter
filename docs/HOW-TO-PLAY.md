# How to play

Super Mams Club Fighter is a one-on-one versus fighting game. Two fighters, one aisle, best of three rounds (two round wins take the
match; change it in **Options**). Each round lasts 99 seconds. Knock your opponent's health bar to zero, or have more health left
(as a percentage) when the timer runs out.

**[Play in your browser](https://bsommers.github.io/super-mamsclub-fighter/play/)**, or run it locally with `npm start`.

## Controls

Six attack buttons: three punches and three kicks, each light, medium or heavy.

| Action | Player 1 keyboard | Player 2 keyboard | Gamepad (standard mapping) | Touch |
|---|---|---|---|---|
| Move left / right | `A` / `D` | `←` / `→` | Left stick or d-pad | Floating stick (left half of the screen) |
| Jump (up), crouch (down) | `W` / `S` | `↑` / `↓` | Stick or d-pad up / down | Stick up / down |
| Light Punch (LP) | `U` | Numpad `7` | X / Square | LP |
| Medium Punch (MP) | `I` | Numpad `8` | Y / Triangle | MP |
| Heavy Punch (HP) | `O` | Numpad `9` | RB / R1 | HP |
| Light Kick (LK) | `J` | Numpad `4` | A / Cross | LK |
| Medium Kick (MK) | `K` | Numpad `5` | B / Circle | MK |
| Heavy Kick (HK) | `L` | Numpad `6` | RT / R2 | HK |
| LP + LK (throw tech) | `U` + `J` | `7` + `4` | LB / L1 (shortcut) | LP + LK |
| MP + MK | `I` + `K` | `8` + `5` | LT / L2 (shortcut) | MP + MK |
| Pause | `Esc` or `P` | `Esc` or `P` | Start | Pause button (top right) |

- Menus: arrow keys or WASD to move, `Enter` / `Space` or any punch to confirm, `Esc` or HK to go back. On the character select
  screen LK or MK picks a random fighter. A gamepad uses A to confirm and B to go back.
- Keys and pad buttons are **remappable** in **Options → Remap controls**; the layout is saved in the browser (`localStorage`).
- Keys are layout-independent (`KeyboardEvent.code`), so `WASD` is the same physical keys on AZERTY keyboards.
- Left and right together count as neutral; up and down together count as up.
- Touch controls appear automatically on touch devices during a fight (player 1 only).

## Motion notation

Special moves use the numpad notation common in fighting-game communities. Imagine a numpad with your fighter facing right:

```
7 8 9        up-back    up    up-forward
4 5 6   =    back     neutral   forward
1 2 3        down-back  down  down-forward
```

Directions are **relative to facing**: when your fighter faces left, "forward" (6) is the left key. `P` means any punch, `K` any kick.

| Notation | Name | How to input it |
|---|---|---|
| `236P` | quarter circle forward | down, down-forward, forward, punch |
| `214K` | quarter circle back | down, down-back, back, kick |
| `623P` | dragon punch | forward, down, down-forward, punch |
| `41236K` | half circle forward | back, down-back, down, down-forward, forward, kick |
| `63214P` | half circle back | forward, down-forward, down, down-back, back, punch |
| `22P` | double down | down, neutral, down, punch |
| `[4]6P` | charge back, then forward | hold back for 45 frames (3/4 of a second), then forward + punch |
| `[2]8K` | charge down, then up | hold down for 45 frames, then up + kick |
| `236236P` | super (double quarter circle) | two quarter circles forward, then punch (needs a full super meter) |

The input buffer forgives sloppy timing: diagonals are optional (a keyboard roll of down, forward still counts as `236`), and a button
pressed up to 4 frames early still comes out.

## Rules of the fight

### Blocking
Hold **back** (away from your opponent) to block.

| Attack level | Standing block (4) | Crouching block (1) |
|---|---|---|
| High | blocks | blocks (and the attack often whiffs over you) |
| Mid | blocks | blocks |
| Low (sweeps, low kicks) | **hit** | blocks |
| Overhead (jump-ins, some specials) | blocks | **hit** |

Blocked specials and supers still deal a little **chip** damage. Blocking an attack pushes you back and gives your opponent a few
frames of advantage or disadvantage: see [FRAME-DATA.md](FRAME-DATA.md).

### Throws
Press **forward or back + HP** right next to the opponent. Throws are unblockable. If you are being thrown, press **LP + LK** within
7 frames to **tech** (break) it. Grapplers (Toilet Hat, Kujo) also have command grabs (`63214P`) that cannot be teched.

### Combos and cancels
Most light and medium normals can be **cancelled into a special** on hit or block: press the motion during the normal. Some specials
cancel into the super. Consecutive hits form a combo; damage scales down as it grows (100 %, 100 %, 80 %, 70 %, 60 %, 50 %, 40 %,
then 30 %), and a juggled opponent can only be hit a few times in the air.

### Super meter
The bar under your health fills when you hit, get blocked, or whiff attacks. At 1000 (full), input your fighter's super
(`236236P` or `236236K`): a screen-darkening multi-hit attack with invulnerable start-up. A super costs the whole bar.

### Dizzy
Every hit also builds an invisible **stun** gauge that drains when you stop getting hit. Take too much at once and you are **dizzy**
for two seconds (120 frames): stars circle your head and you cannot act. Heavy fighters (Toilet Hat, Cujo, the bosses) resist longer.

### Knockdowns
Sweeps, launchers and many specials knock you down. You get up automatically, invulnerable while rising, so there is no way to
attack someone lying on the floor.

### Projectiles
Fireball-style specials (pills, hairballs, arrows, rings, bark blasts) travel across the stage. Two projectiles that meet cancel out.
Jump over them, block them, or trade one of your own.

### Timer and draws
When time runs out the fighter with the higher health percentage wins the round. An exact tie gives both fighters a point, unless that
would end the match in a draw: then the next round is sudden death.

## Modes

| Mode | What it is |
|---|---|
| **Arcade** | Pick a fighter and climb the Members' Tournament ladder: 8 regular opponents with rising CPU levels, then the sub-boss **Jesse** and the final boss **Kujo**. Losing offers a continue. Clearing it plays your fighter's ending and **unlocks both bosses** for every mode. |
| **Versus** | 1P vs 2P (both on one keyboard, or keyboard + pads), 1P vs CPU, or CPU vs CPU. Pick fighters, then a stage (or Random). |
| **Training** | Practise against a dummy (see below). |
| **Play Quick Match** | Random fighters and stage, you vs the CPU, no menus. |
| Title screen | Leave the title alone and it plays CPU vs CPU attract fights behind the menu. |

**Options**: CPU difficulty (1 to 8), rounds to win (1, 2 or 3), round time (30, 60 or 99 seconds), graphics quality, volumes,
key and pad remapping. Settings persist in the browser.

### Training
Open **Training Settings** from the pause menu during a training session:

- **Dummy**: stand, crouch, jump, block (standing), crouch block, or a live CPU opponent.
- **Infinite health** and **infinite meter** (on by default), so you can practise supers and long combos.
- **Input display**: a scrolling list of your recent directions and buttons, to check your motions.
- **Apply & reset positions** returns both fighters to their start marks.

## Tips

- Every fighter has a reversal (`623` or `[2]8` with an invulnerable start-up): use it when you are pressured on wake-up, but it is
  heavily punishable if blocked.
- Zoners (Lady Melanie, Fatniss) want distance; rushdown and grapplers (Pete, Toilet Hat, Kujo) want you next to them.
- Low attacks beat a standing guard and jump-ins beat a crouching guard: mix them up.
- Tripper Dipper's specials are **charge** moves: walk back (which also blocks) to keep the charge ready.
- Dumb Bunny's damage is random (some moves vary by up to 60 %). That is the joke.

## URL shortcuts (for testers)

| URL parameter | Effect |
|---|---|
| `?autostart=1&p1=<id>&p2=<id>&stage=<id>&seed=N` | Skip the menus and start a fight at once (you vs CPU) |
| `&bot=1` | Let a level-8 CPU play player 1 too (watch a CPU vs CPU fight) |
| `&diff=1..8`, `&rounds=1..3`, `&time=5..99` | CPU level, rounds to win and round time for this session only |
| `?attract=1` | Endless CPU vs CPU fights with the HUD |
| `?unlock=1` | Unlock the bosses without clearing Arcade |

Fighter ids: `ned pete super-colby lady-melanie dumb-bunny fatniss toilet-hat fencing-ferret cujo tripper-dipper jesse kujo`.
Stage ids: `pharmacy-counter loading-docks tire-shop food-court christmas-trees rafters-rooftop`.
