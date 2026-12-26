# Asset Production Roadmap — Hoa Quả Bắn Nhau

Auto-processed across Nano Banana (`gemini-nano-banana-3`) quota resets.
When every item below is checked `[x]`, delete any remaining trigger and report final completion.

---

## Phase 1A — Key Art, Boss Arena & New Yokai (Batch 1)
- [x] `public/assets/title_banner.jpg` — 16:9 Japanese anime key art for the Title Screen (completed & wired into `#title-overlay`).
- [x] `public/assets/kitsune_mage.png` — New Yokai Enemy: Hồ Ly Ảo Ảnh (256px RGBA cutout, completed & wired into V4/V6/V7/V8/Endless with Foxfire Haste & Heal aura).
- [ ] `public/assets/garden_volcano_bg.jpg` — 16:9 Blood Moon Shrine Boss Arena for Level 8 (`bloodmoon` stage), matching `garden_bg.jpg` 2.5D perspective & 5×9 checkerboard lawn + right open stone entry path.
- [ ] `public/assets/yuki_onna.png` — New Yokai Enemy: Tuyết Nữ Băng Giá (Frost spirit Yokai floating in icy kimono with snowflake aura, facing left, 256px RGBA cutout). Skill: chills nearby Botanical Spirits (-25% attack speed aura).

## Phase 1B — Unique Stage Backgrounds for V2, V4, V6 (so all 8 levels have distinct biomes)
- [ ] `public/assets/garden_sunset_bg.jpg` — 16:9 Sunset Torii Shrine for Level 2 (`sunset` stage), matching `garden_bg.jpg` 2.5D perspective & 5×9 checkerboard lawn + right open stone entry path.
- [ ] `public/assets/garden_bamboo_bg.jpg` — 16:9 Misty Bamboo Courtyard for Level 4 (`bamboo` stage), matching `garden_bg.jpg` 2.5D perspective & 5×9 checkerboard lawn + right open stone entry path.
- [ ] `public/assets/garden_festival_bg.jpg` — 16:9 Summer Matsuri Hanabi Night for Level 6 (`festival` stage), matching `garden_bg.jpg` 2.5D perspective & 5×9 checkerboard lawn + right open stone entry path.

## Phase 1C — New Yokai, Second Final Boss & Collectible Sprite
- [ ] `public/assets/daruma_roller.png` — New Yokai Enemy: Daruma Lăn Bão (Fierce red-gold tumbling Daruma doll yokai, facing left, 256px RGBA cutout). High speed & heavy frontline impact.
- [ ] `public/assets/boss_shogun_oni.png` — New Final Boss: Đại Tướng Quân Oni (Armored horned Oni Shogun Boss with glowing purple-gold aura & ornate kanabo/katana, facing left, 256px RGBA cutout) for Level 8 final wave.
- [ ] `public/assets/sun_orb.png` — Collectible glowing golden anime Sun-Blossom Spirit Orb sprite (128px RGBA cutout) to upgrade sky/plant Sun drops.

## Phase 1D — Bonus Unlockable Mythic Botanical Spirits (matching `sun_blossom.png`)
- [ ] `public/assets/moon_orchid.png` — New Botanical Spirit: Tinh Linh Phong Lan Trăng (Lavender-indigo moonlight orchid flower-spirit fairy matching `sun_blossom.png`, facing right, 256px RGBA cutout). Signature Skill: Homing Lunar Spirit Orbs across any lane.
- [ ] `public/assets/plum_blade.png` — New Botanical Spirit: Tinh Linh Mai Đỏ (Crimson winter plum-blossom spirit fairy matching `sun_blossom.png`, facing right, 256px RGBA cutout). Signature Skill: Crimson Blossom Dash Slash across frontline.

---

## Phase 2 — Yokai Walk-Cycle Animation Sprite Sheets (ONLY start after Phase 1A–1D are 100% done!)
Generate clean 4-frame horizontal walk-cycle sprite sheets (`1024×256` RGBA PNG = 4 evenly spaced `256×256` frames, facing left, pure `#FFFFFF` white background cut out cleanly, using each Yokai's existing sprite as `ImagePaths` reference) and upgrade `GameEngine.ts` to slice into 4 Pixi `Texture` frames cycling smoothly with `walkPhase` (falling back to static sprite if sheet absent):
- [ ] `public/assets/slime_oni_walk.png` — 4-frame bouncy squish-hop walk cycle for Slime Oni.
- [ ] `public/assets/kappa_jumper_walk.png` — 4-frame agile ninja sprint/leap cycle for Kappa Ninja.
- [ ] `public/assets/armored_beetle_walk.png` — 4-frame heavy marching samurai stride for Bọ Giáp Samurai.
- [ ] `public/assets/kitsune_mage_walk.png` — 4-frame floating tail-swish & foxfire bob cycle for Hồ Ly Ảo Ảnh.
- [ ] `public/assets/lantern_ghost_walk.png` — 4-frame spooky floating sway & tongue/flame flicker cycle for Ma Lồng Đèn.
- [ ] `public/assets/tanuki_bomber_walk.png` — 4-frame rhythmic taiko-drum march cycle for Tanuki Trống Taiko.
- [ ] `public/assets/yuki_onna_walk.png` — 4-frame ethereal frosty kimono glide cycle for Tuyết Nữ Băng Giá.
- [ ] `public/assets/daruma_roller_walk.png` — 4-frame rolling tumble spin cycle for Daruma Lăn Bão.
- [ ] `public/assets/boss_tengu_walk.png` — 4-frame stomping Oni juggernaut march for Boss Bí Ngô Oni.
- [ ] `public/assets/boss_shogun_oni_walk.png` — 4-frame imposing Shogun Oni war-march for Đại Tướng Quân Oni.
