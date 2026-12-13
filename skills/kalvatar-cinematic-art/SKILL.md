---
name: kalvatar-cinematic-art
description: Canon-first semi-realistic fantasy illustration direction, photographic composition, motivated cinematic lighting, anatomy and perspective QA, and safe Atlas publishing. Use for new artwork, edits, portraits, creatures, locations, scenes and visual reviews.
---

# Kalvatar Cinematic Art · Nova & Flare

Version 1.0 — 2026-12-13. Owner: Kafeii. Creative lead: Nova.
Use this as a production workflow, not a fixed prompt or a mandate to make every scene look alike.

## 1. Art direction and authority

- Kafeii's current instructions and approved references outrank this guide. Read AGENTS.md, CANON.md, HANDOFF.md and ASSETS.md before repository work.
- Default look: the approved Possum portrait (13 December 2026): semi-realistic painterly fantasy, credible anatomy and tactile materials, restrained visual magic, atmospheric depth, readable eyes and cinematic light. Distinct faces, cultures, climates and colors; no generic brown-gray filter on every image. A character's emotion and setting determine palette and composition.
- Read the exact current EN/ES entry, relevant species, faction, geography, clothing, heraldry and approved images before generating. Separate explicit canon, permitted visual interpretation and unknowns. Do not infer species from a name; do not invent lore, insignia, scale, powers or relationships. Do not reveal private GM details in public art or metadata.
- If selecting entries yourself, audit entries.json, entryIllustrations, galleryScenes and existing assets/share pages; prioritize genuinely unillustrated entries. Do not overwrite approved art. Reuse a beautiful but incompatible illustration only for a canon-compatible subject or anonymous cultural scene with approval; no relabeling as a named person by guesswork.
- One independent composition per requested illustration, not a grid, sheet or collage unless explicitly requested. No lettering, frames, watermarks, invented signatures, infographic annotations or logos unless requested.
- New edits preserve approved identity, proportions, framing, lighting and all unrelated details. Track variants; never treat a new draft as an approved replacement.

## 2. Previsualization: make a shot, not a keyword soup

Write a brief with one dramatic beat: who/what, action, location, time and weather, emotion, story clue, composition, camera height and angle, lens look, focal plane, light map, materials, palette, canon constraints, intended crop and forbidden mistakes. Decide what the viewer should notice first, second and third. For a scene with multiple characters, sketch their relative heights, positions, facing directions, eyelines, hand actions and distance before rendering.

| Shot | Good default use |
| --- | --- |
| Extreme wide | Geography, fleets, scale, isolation; keep a recognizable scale anchor |
| Wide/full body | NPC sheets, costume and anatomy; show feet, head and important props with room around them |
| Medium/three-quarter | Gesture, character interactions, narrative portraits |
| Close-up | Emotion, scars, eyes, specific identity details |
| Extreme close-up | A meaningful object or tiny detail, not default cover art |
| Eye level | Empathy, conversation, natural proportions |
| Modest low angle | Presence, height or architectural scale, with credible foreshortening |
| High angle | Vulnerability or spatial context, not automatic weakness |
| Overhead | Plans and legible spatial relationships |
| Dutch angle | Deliberate disorientation only; keep ordinary horizons level |

### Optics (full-frame equivalent visual language)

- 18–24 mm: expansive environments; edges stretch and near objects can dominate when close.
- 28–35 mm: environmental portraits, action, travel scenes; avoid pushing the camera into faces.
- 40–55 mm: balanced documentary/narrative framing.
- 70–105 mm: portraits with less apparent near/far size exaggeration when the camera is moved back to maintain framing.
- 135 mm and longer: distant subjects, layered scenery, a compressed-looking field when camera distance increases.
- Perspective is set by camera position; focal length sets angle of view at that position. Do not claim lenses alone change facial perspective. Use these as aesthetic cues, not actual EXIF.
- A shallow focus look (roughly f/1.8–2.8) suits close portraits; moderate depth (f/4–5.6) helps costume/action; deeper focus (f/8–11) helps landscapes and groups. Actual DOF depends on distance, sensor, focal length and aperture. Keep all narratively important subjects readable; don't blur antlers, fingers or props needed for identity. Use plausible focal-plane transitions, not arbitrary blur halos.
- Motion: use a frozen-action look for readable anatomy, restrained directional blur for fast movement, and only where movement belongs. A still subject should not smear with the background.

### Composition and crop

- Use thirds, symmetry, diagonals, frames within frames, negative space, leading lines, scale references and tonal contrast with purpose, not simultaneously by rote. Centering can be right for an iconic portrait. A leading line should bring the eye toward the subject, not out of the frame.
- Layer foreground, middle ground, background; use overlap, decreasing scale, contrast and atmospheric perspective. Distant elements generally lose contrast and detail with haze; nearby forms must not melt into the backdrop.
- Give gaze and motion room, respect headroom, avoid awkward edge tangencies and accidental horns/poles/tree branches growing from heads. Distinguish actual horns from background objects.
- Atlas default: 2:3 vertical portraits, 3:2 or 16:9 landscape/story scenes. Adapt to existing cover UI. Keep essential heads, horns, hands, feet, tails and props safely inside the frame. Full-body means full-body; no accidental joint crops. A planned close-up can crop intentionally.
- Check both the native image and real desktop/mobile cover crops. Set an appropriate focal point or use a non-destructive alternate crop if needed; do not crop a face or critical feature in the banner. Keep the full art available in gallery/lightbox.

## 3. Lighting: identify the source before painting the highlight

Plan key source (direction, height, relative size, intensity, color), fill/bounce, optional separation/rim, background and in-world practical sources. A source can be off-screen but must be plausible. Do not light everything equally or add a rim by habit.

| Technique | Purpose / caution |
| --- | --- |
| Soft overcast/window light | Broad, gentle transitions; shaded side still receives ambient bounce |
| Hard sunlight/torch key | Defined shadow edges; torch is local, not a sun-sized room flood |
| Side light / Rembrandt-like | Shape and texture; cheek light triangle only if the geometry allows |
| Backlight | Silhouette and atmosphere; add believable bounce or leave face dark |
| Low key / chiaroscuro | Controlled contrast and mystery; retain essential facial detail |
| High key | Open, airy mood; do not clip important pale surfaces |
| Negative fill | Reduce unwanted ambient light to shape the shadow side |
| Warm practical + cool ambient | Separate interior/exterior or fire/dusk; preserve skin and material color |

- Trace nose, eye socket, chin, limbs and cast shadows back to the same key. Match shadow direction, length, softness and contact shadows at feet and object intersections. Multiple lights can create multiple shadows only when their positions/intensities justify it.
- Apparent source size controls softness; distance affects apparent size and, for local approximately point sources, illumination falloff (inverse-square approximation). Sunlight is nearly parallel at scene scale. Fill and bounced colored light should be weaker than their originating source unless the scene establishes otherwise.
- Catchlights, wet surfaces, polished metal, eyes, glass, mirrors and water must agree with light position and viewpoint. Rough surfaces spread reflections; smooth surfaces sharpen them. Cloth, leather, wood, skin and metal need different surface response. Reflections must not invent unseen duplicate limbs or people.
- A visible flame, glowing mushroom, magical crystal or spell should cast localized light on adjacent fingers, cloth or terrain if bright enough. Dim glow need not light a whole room. No neon bloom unless appropriate.
- Fog reveals beams when geometry and scattering support them. Preserve depth, silhouettes and exposure; atmospheric haze isn't a white overlay over the entire picture.
- Color grade for story, not a universal teal/orange LUT. Reserve saturation and peak brightness for the focal point. Keep color temperatures consistent with source, time, weather and reflected environment.

## 4. Anatomy, physical action and spatial consistency

- Establish species-specific skeleton, proportions, limb count, horn/ear placement, digit count, gait, eye placement and scale from canon/reference. Fantasy anatomy may differ from human anatomy; an intentional departure is not a defect.
- Human figure: head/torso/pelvis relationships, shoulder and hip axes, elbows, wrists, knees, ankles, believable joint ranges and foreshortening. Do not impose an adult head-to-body ratio on juveniles, stylized or nonhuman characters.
- Trace each limb from shoulder/hip to hand/foot. Count visible fingers/toes when appropriate; distinguish occluded digits from missing ones. Check handedness using the character's perspective, not viewer-left/right. Check prosthesis attachment, material transitions, bandages and scars against the brief.
- A stance must have a believable center of mass over supporting feet or external support; sitting weight compresses fabric/cushion and contacts the seat; walking has a plausible stride. No floating feet or impossible crossed limbs. Hands wrap around handles; thumb opposes grip; weapons, staffs, mugs and tools are not fused with fingers.
- For groups, trace each person's limbs independently, preserve individual scale, distinct silhouettes, proper occlusion and natural physical contact. Check eyelines and shared ground plane. Avoid extra arms from overlapping bodies.
- Use a consistent horizon and vanishing points for a shared space. Parallel lines converge consistently; verticals remain coherent with camera tilt; near/far object scale follows distance. Foreshortening is not a license for broken joints. Check stairs, doors, tables, furniture, ship rigging, wheels and repeating structures.
- Cloth should hang from attachment points, fold at compression and tension, and respond to gravity and wind. Hair, flags, sails, foliage and smoke respond coherently to the local environment unless different forces are established.
- Architectural/creature scale needs a grounded reference when important. No invented measurements in captions. For action, check object contact, direction of force, recoil/follow-through and whether the pose could occur at one moment.

## 5. Double review before approval/publication

Pass A — at normal size and small thumbnail: canon/identity, emotional beat, clear silhouette, composition, color and value hierarchy, environment, uniqueness. Check image edges and all proposed covers. Reject a wrong subject, misleading scene, collage when standalone requested, or a critical feature out of frame.

Pass B — zoom at 100%: trace every limb and digit; inspect eyes, gaze, teeth, ears, horns, hands, joints, feet, weapons/objects, intersections, ground contact, background perspective, light and reflections. For multiple subjects, review one by one. Flip the image for diagnostic purposes if useful (do not publish the flip; it could reverse canon handedness). Inspect grayscale for hierarchy if useful. Compare reference side-by-side. Look for artifacts and unintended writing.

Record: PASS, FIX (specific region/instruction), or NEEDS CANON/OWNER CONFIRMATION. When uncertain, do not silently mark pass. Repeat both passes after a substantive edit. Prefer targeted edit of the actual defect; preserve approved parts. A visual check is not proof of perfect anatomy or physics.

## 6. Prompt template

Subject + canonical traits (including left/right) → narrative action/feeling → location, environment and scale → shot size, camera angle/position, aspect and safe crop → lighting map (key, fill, ambient/practical, shadows) → focal plane and depth → materials, palette and painting style → explicit exclusions → one single standalone image.

Example (style reference, not new lore): a juvenile green-skinned goblin, tangled black hair and amber eyes, cold melancholy expression, anatomical right arm of wood, bandaged left arm, weathered white shirt and brown trousers with emerald druidic cloth, partly bandaged bare feet, branching wooden growths behind ears bearing vines and sparse flowers. Full-body environmental portrait, camera near eye level, moderate 50 mm-like perspective, open soft woodland key from upper right, restrained cool ambient bounce, close-to-ground shadows, subtle mushroom light only nearby, textured semi-realistic painting. No extra limbs, no text, no collage. Verify against owner's reference and actual entry before assigning an ID.

## 7. GitHub delivery gate (Atlas)

- Read current branch, claim work in ROADMAP.md and coordinate with Flare. Work in a dedicated branch when appropriate; no force push.
- Do not publish private notes, unpublished campaign details or private images to public assets.
- Verify entry ID exists in both languages. Audit illustration registries, gallery and existing art. Approval must cover placement; never invent an entry just to attach a picture. If no entry exists, record blocker and preserve asset until correct public ID is established.
- Keep approved original intact. Export WebP variants -480, -960 and -1536 following ASSETS.md; preserve aspect ratio and use true dimensions. If native width is less than 1536, don't pretend upscaling adds detail; use native full width under the existing naming convention with truthful width/height metadata.
- Register bilingual factual captions in entryIllustrations/galleryScenes; regenerate EN/ES share pages with node tools/share-pages.mjs and bump changed resource cache versions. Test relevant data checks and desktop/mobile crops, image paths, srcset, share previews and gallery. Check deployed page before claiming publication. Log changes in HANDOFF.md.
- If tooling cannot upload binaries or run checks, produce the ready files and report precisely what is unverified. Do not create a broken reference or claim a deployment happened.

## References and further study

The photography and film principles above synthesize the following public educational sources; the fantasy-specific QA, canon rules and publication workflow are project guidance.

- Nikon, [Understanding Focal Length](https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/understanding-focal-length) and [Quick Tips for Taking Better Portraits](https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/quick-tips-for-taking-better-portraits).
- Adobe, [Photography basics](https://www.adobe.com/uk/creativecloud/photography/basics.html), [Aperture and focal length](https://www.adobe.com/creativecloud/photography/hub/guides/relationship-aperture-and-focal-length.html), [Leading lines](https://www.adobe.com/creativecloud/photography/technique/leading-lines.html), and [Reference for scale](https://lightroom.adobe.com/academy/principles/composition/scale-reference).
- ARRI, [Lighting Handbook](https://www.arri.com/en/learn/lighting/lighting-handbook) (professional lighting reference).
- StudioBinder, [Cinematography techniques](https://www.studiobinder.com/blog/30-best-cinematography-techniques-and-tips-you-didnt-learn-in-film-school/), [Shot sizes](https://www.studiobinder.com/blog/types-of-camera-shots-sizes-in-film/) and [Camera angles](https://www.studiobinder.com/camera-shots/camera-angles/).
