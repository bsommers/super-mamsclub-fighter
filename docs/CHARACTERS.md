# Characters

> Generated from `src/data/roster.js`. Full frame data (start-up, active, recovery, advantage) for every move: [FRAME-DATA.md](FRAME-DATA.md).

Twelve members entered the Mams Club Members' Tournament: ten regulars and two bosses. **Jesse** and **Kujo** are unlocked by
clearing Arcade mode once (or with `?unlock=1`). Motions are numpad notation relative to facing (see [HOW-TO-PLAY.md](HOW-TO-PLAY.md#motion-notation)).

| | Fighter | Style | Health | Home stage |
|---|---|---|---|---|
| <img src="site/assets/portraits/ned.png" width="56" alt=""> | [**Ned the Pharmacist**](#ned) *Keeper of the Counter* | all-rounder | 1000 | The Pharmacy Counter |
| <img src="site/assets/portraits/pete.png" width="56" alt=""> | [**Perring Parkway Pete**](#pete) *The Toll Road Rat* | rushdown | 1040 | Loading Docks |
| <img src="site/assets/portraits/super-colby.png" width="56" alt=""> | [**Super Colby**](#super-colby) *The Top-Shelf Tabby* | aerial | 1000 | The Rafters |
| <img src="site/assets/portraits/lady-melanie.png" width="56" alt=""> | [**Lady Melanie**](#lady-melanie) *Queen of the Coupon Book* | zoner | 880 | Food Court |
| <img src="site/assets/portraits/dumb-bunny.png" width="56" alt=""> | [**Dumb Bunny**](#dumb-bunny) *Lost in Aisle Twelve* | unpredictable | 1000 | Christmas Tree Aisle |
| <img src="site/assets/portraits/fatniss.png" width="56" alt=""> | [**Fatniss Colberdeen**](#fatniss) *The Cheese-Aisle Archer* | archer | 990 | Food Court |
| <img src="site/assets/portraits/toilet-hat.png" width="56" alt=""> | [**Toilet Hat**](#toilet-hat) *Sovereign of Aisle Two-Ply* | grappler | 1190 | Tire Center |
| <img src="site/assets/portraits/fencing-ferret.png" width="56" alt=""> | [**Fencing Ferret**](#fencing-ferret) *The Price-Tag Duelist* | poker | 950 | Christmas Tree Aisle |
| <img src="site/assets/portraits/cujo.png" width="56" alt=""> | [**Cujo**](#cujo) *The Caped Bulk Buyer* | power | 1050 | Loading Docks |
| <img src="site/assets/portraits/tripper-dipper.png" width="56" alt=""> | [**Tripper Dipper**](#tripper-dipper) *The Glow-Ring Avenger* | charge | 1000 | The Rafters |
| <img src="site/assets/portraits/jesse.png" width="56" alt=""> | [**Jesse**](#jesse) *The Ghost of Aisle Thirteen* | boss | 1050 | Christmas Tree Aisle |
| <img src="site/assets/portraits/kujo.png" width="56" alt=""> | [**Kujo**](#kujo) *The Bracket Rigger* | boss | 1000 | The Rafters |

<a id="ned"></a>
## Ned the Pharmacist

<img src="site/assets/portraits/ned.png" width="160" align="right" alt="Ned the Pharmacist">

*Keeper of the Counter.* Has counted pills since the pills were the size of grapes. Fights to keep the pharmacy's honour and the line moving.

- **Id** `ned` · **style** all-rounder · **health** 1000 · **height** 1.78 m · **walk** 3.2 / 2.6 · **throw** 120 damage
- **Home stage** The Pharmacy Counter
- **Model** Ned the Pharmacist from the sibling 3D game *pharma3D* (Mixamo rig and clips). CC0.

| Input | Move | Notes |
|---|---|---|
| `236P` | Pill Toss | projectile |
| `623P` | Refill Rising | invulnerable start-up, launcher, cancels into super |
| `214K` | Mortar and Pestle Mixer | 3 hits |
| `236236P` | **Pharmacy Closing Time** (super) | invulnerable start-up, 5 hits; costs a full meter |

Signature normals: Childproof Cap Twist (`5HP`), Prescription Pop-Up (`2HP`), Wet Floor Sign (`2HK`).

<a id="pete"></a>
## Perring Parkway Pete

<img src="site/assets/portraits/pete.png" width="160" align="right" alt="Perring Parkway Pete">

*The Toll Road Rat.* Lives behind the loading docks and knows every shortcut, including several through the walls. Never pays tolls.

- **Id** `pete` · **style** rushdown · **health** 1040 · **height** 1.6 m · **walk** 4.3 / 3 · **throw** 120 damage
- **Home stage** Loading Docks
- **Model** Meshy AI model by Bill Sommers from his own artwork (from *Colbdysseus*). **CC-BY-4.0**.

| Input | Move | Notes |
|---|---|---|
| `236K` | Parkway Pounce | dashes forward, cancels into super |
| `214P` | Gutter Gnaw | overhead |
| `623K` | Toll Booth Twister | invulnerable start-up, launcher |
| `236236K` | **Rush Hour Gridlock** (super) | invulnerable start-up, 6 hits; costs a full meter |

Signature normals: Cheese Rind Haymaker (`5HP`), Tail Trip (`2MK`).

<a id="super-colby"></a>
## Super Colby

<img src="site/assets/portraits/super-colby.png" width="160" align="right" alt="Super Colby">

*The Top-Shelf Tabby.* Insists he can fly. Technically he falls with great confidence. Sleeps on the highest pallet in the store.

- **Id** `super-colby` · **style** aerial · **health** 1000 · **height** 1.25 m · **walk** 3.4 / 2.6 · **throw** 120 damage
- **Home stage** The Rafters
- **Model** Meshy AI model by Bill Sommers from his own artwork (from *Colbdysseus*); chest emblem replaced with an original paw-print badge. **CC-BY-4.0**.

| Input | Move | Notes |
|---|---|---|
| `236P` | Hairball Hover | projectile |
| `214K` | Ceiling Cat Drop | air only, overhead |
| `623P` | Nine Lives Spiral | invulnerable start-up, 2 hits, launcher |
| `236236K` | **Catnip Cyclone** (super) | invulnerable start-up, 6 hits; costs a full meter |

Signature normals: Scratching Post (`2HP`), Pallet Pounce (`j.HK`).

<a id="lady-melanie"></a>
## Lady Melanie

<img src="site/assets/portraits/lady-melanie.png" width="160" align="right" alt="Lady Melanie">

*Queen of the Coupon Book.* Has never paid full price for anything, including this fight. Her purse holds forty pill bottles and a grudge.

- **Id** `lady-melanie` · **style** zoner · **health** 880 · **height** 1.6 m · **walk** 2.8 / 2.8 · **throw** 120 damage
- **Home stage** Food Court
- **Model** Meshy AI model by Bill Sommers from his own artwork (from *Colbdysseus*). **CC-BY-4.0**.

| Input | Move | Notes |
|---|---|---|
| `236P` | Pill Bottle Lob | projectile |
| `214P` | Coupon Cutter | projectile, low |
| `623K` | Purse Pivot | invulnerable start-up, launcher |
| `236236P` | **Clearance Rack Barrage** (super) | 5-hit projectile, invulnerable start-up; costs a full meter |

Signature normals: Purse Swing (`5HP`), Sensible Shoe (`5HK`), Shopping Cart Nudge (`2MK`).

<a id="dumb-bunny"></a>
## Dumb Bunny

<img src="site/assets/portraits/dumb-bunny.png" width="160" align="right" alt="Dumb Bunny">

*Lost in Aisle Twelve.* Came in for carrots in 2019 and never found the exit. Every punch is a surprise, mostly to the bunny.

- **Id** `dumb-bunny` · **style** unpredictable · **health** 1000 · **height** 1.1 m · **walk** 3.6 / 3 · **throw** 120 damage
- **Home stage** Christmas Tree Aisle
- **Model** From the *Dumb Bunny* asset set (rigid part model, posed by pivots). CC0.

| Input | Move | Notes |
|---|---|---|
| `236P` | Carrot Catapult | projectile, random damage ±50 % |
| `22K` | Hop To It | overhead, random damage ±40 % |
| `623P` | Ear Helicopter | invulnerable start-up, 3 hits, launcher |
| `214K` | Bunny Lottery | dashes forward, random damage ±60 % |
| `236236K` | **Hare-Brained Scheme** (super) | invulnerable start-up, 5 hits, random damage ±30 %; costs a full meter |

Signature normals: Thumper (`5HK`), Floppy Ear Sweep (`2HK`).

<a id="fatniss"></a>
## Fatniss Colberdeen

<img src="site/assets/portraits/fatniss.png" width="160" align="right" alt="Fatniss Colberdeen">

*The Cheese-Aisle Archer.* Volunteered as tribute for the free-sample line. Never misses a target or a snack, in that order.

- **Id** `fatniss` · **style** archer · **health** 990 · **height** 1.15 m · **walk** 2.9 / 2.8 · **throw** 120 damage
- **Home stage** Food Court
- **Model** From *Cheesemageddon* (quadruped rig: front legs act as arms). CC0.

| Input | Move | Notes |
|---|---|---|
| `236P` | Bulk-Aisle Arrow | projectile |
| `623P` | Skylight Arrow | projectile, invulnerable start-up |
| `214K` | Cheese Wheel Trap | projectile, low |
| `236236P` | **Volley of the Bulk Aisle** (super) | 5-hit projectile, invulnerable start-up; costs a full meter |

Signature normals: Bowstring Snap (`5MP`), Quiver Upper (`2HP`).

<a id="toilet-hat"></a>
## Toilet Hat

<img src="site/assets/portraits/toilet-hat.png" width="160" align="right" alt="Toilet Hat">

*Sovereign of Aisle Two-Ply.* Wears the bulk 48-pack as a crown and the plunger as a sceptre. Will not be flushed. Will flush you.

- **Id** `toilet-hat` · **style** grappler · **health** 1190 · **height** 1.8 m · **walk** 2.6 / 2.2 · **throw** 110 damage
- **Home stage** Tire Center
- **Model** **New procedural model** built from `tools/assets/specs/toilet-hat.json`. CC0.

| Input | Move | Notes |
|---|---|---|
| `63214P` | Plunger Pull | command grab, 155 damage |
| `41236K` | Flush Rush | knockdown, dashes forward |
| `22P` | Porcelain Press | overhead, knockdown |
| `623P` | Lid Flip | invulnerable start-up, launcher |
| `236236P` | **Royal Flush** (super) | command grab, 320 damage, invulnerable start-up; costs a full meter |

Signature normals: Porcelain Palm (`5HP`), Bowl Brush Boot (`5HK`), Bath Mat Slide (`2HK`).

<a id="fencing-ferret"></a>
## Fencing Ferret

<img src="site/assets/portraits/fencing-ferret.png" width="160" align="right" alt="Fencing Ferret">

*The Price-Tag Duelist.* Trained in the noble art of the price-gun duel. Every jab comes with a sticker you cannot peel off.

- **Id** `fencing-ferret` · **style** poker · **health** 950 · **height** 1.2 m · **walk** 3.8 / 3.2 · **throw** 120 damage
- **Home stage** Christmas Tree Aisle
- **Model** From the *Dumb Bunny* asset set (procedural part model). CC0.

| Input | Move | Notes |
|---|---|---|
| `236P` | Aisle Nine Lunge | dashes forward, cancels into super |
| `214P` | Sticker Flurry | 4 hits |
| `623K` | Riposte Rise | invulnerable start-up, launcher |
| `236236P` | **Touche Clearance** (super) | invulnerable start-up, 6 hits; costs a full meter |

Signature normals: Price-Gun Poke (`5MP`), Markdown Thrust (`5HP`), Low Price Lunge (`2MK`).

<a id="cujo"></a>
## Cujo

<img src="site/assets/portraits/cujo.png" width="160" align="right" alt="Cujo">

*The Caped Bulk Buyer.* A good boy in a red cape who buys dog biscuits by the pallet. Hits like a forklift, apologises like a puppy.

- **Id** `cujo` · **style** power · **health** 1050 · **height** 1.9 m · **walk** 2.8 / 2.4 · **throw** 120 damage
- **Home stage** Loading Docks
- **Model** **New procedural model** built from `tools/assets/specs/cujo.json`. CC0.

| Input | Move | Notes |
|---|---|---|
| `41236P` | Mastiff Maul | knockdown, dashes forward |
| `236P` | Bark Blast | projectile |
| `623P` | Cape Swoop | invulnerable start-up, launcher |
| `236236P` | **Good Boy Avalanche** (super) | invulnerable start-up, 4 hits; costs a full meter |

Signature normals: Paw of Justice (`5HP`), Tail Wag Whack (`5HK`), Fetch Uppercut (`2HP`).

<a id="tripper-dipper"></a>
## Tripper Dipper

<img src="site/assets/portraits/tripper-dipper.png" width="160" align="right" alt="Tripper Dipper">

*The Glow-Ring Avenger.* A masked tabby who patrols the rafters with a glowing ring he swears he did not buy in the toy aisle.

- **Id** `tripper-dipper` · **style** charge · **health** 1000 · **height** 1.3 m · **walk** 3.3 / 3 · **throw** 120 damage
- **Home stage** The Rafters
- **Model** **New procedural model** built from `tools/assets/specs/tripper-dipper.json` (original ring emblem). CC0.

| Input | Move | Notes |
|---|---|---|
| `[4]6P` | Ring Toss | projectile |
| `[2]8K` | Dipper Flip | invulnerable start-up, launcher |
| `[4]6K` | Tabby Tumble | low, dashes forward |
| `236236K` | **Glow Ring Overload** (super) | invulnerable start-up, 5 hits; costs a full meter |

Signature normals: Mask Spin Kick (`5HK`), Domino Drop (`2HK`).

<a id="jesse"></a>
## Jesse (boss)

<img src="site/assets/portraits/jesse.png" width="160" align="right" alt="Jesse">

*The Ghost of Aisle Thirteen.* A giant spectral cat who haunts the seasonal aisle. Knocks things off shelves from the other side.

- **Id** `jesse` · **style** boss · **health** 1050 · **height** 2.6 m · **walk** 2.8 / 2.4 · **throw** 120 damage
- **Home stage** Christmas Tree Aisle
- **Model** From *Cheesemageddon* (giant ghost-cat quadruped). CC0.

| Input | Move | Notes |
|---|---|---|
| `236P` | Spectral Hairball | projectile |
| `214K` | Phantom Pounce | invulnerable start-up |
| `623P` | Nine-Story Swipe | invulnerable start-up, launcher |
| `22P` | Poltergeist Purr | overhead, knockdown |
| `236236P` | **Haunted Clearance** (super) | invulnerable start-up, 6 hits; costs a full meter |

Signature normals: Shelf Swipe (`5HP`), Ectoplasm Stomp (`5HK`), Phantom Tail (`2HK`).

<a id="kujo"></a>
## Kujo (boss)

<img src="site/assets/portraits/kujo.png" width="160" align="right" alt="Kujo">

*The Bracket Rigger.* Cujo's evil twin. Rigged the tournament bracket, the raffle and the free-sample rotation. Spiked collar, zero refunds.

- **Id** `kujo` · **style** boss · **health** 1000 · **height** 1.95 m · **walk** 3 / 2.6 · **throw** 140 damage
- **Home stage** The Rafters
- **Model** **New procedural model** built from `tools/assets/specs/kujo.json` (Cujo's build, darker coat). CC0.

| Input | Move | Notes |
|---|---|---|
| `63214P` | Rigged Bracket | command grab, 170 damage |
| `236K` | Brindle Barrage | 3 hits, dashes forward |
| `623P` | Spiked Collar Rise | invulnerable start-up, launcher |
| `236P` | Hostile Howl | projectile |
| `236236P` | **Hostile Takeover** (super) | invulnerable start-up, 5 hits; costs a full meter |

Signature normals: No-Refund Hook (`5HP`), Brindle Boot (`5HK`), Fine Print Sweep (`2HK`).

---

Every name, move name and bio is original (warehouse-store and pharmacy parody). Mams Club is a fictional store.
