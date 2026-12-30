# MuPi Rechenspaß · Learning garden

Built-in image_gen tool, no CLI/API fallback.
Final image: assets/learning-garden.png (landscape wallpaper).
Reference: the previously generated MuPi Party cover, inspected in this chat;
used only for mascot/style. No private core graphics copied.
Original tree art: assets/counting-tree.svg, authored as editable SVG.
Road surfaces: style.css; no countable decoration baked into the wallpaper.

Final prompt:
Create one landscape 16:9 illustrated wallpaper for a preschool MuPi math and
sorting app. Use attached MuPi Party icon ONLY as reference for MuPi character
and polished soft 3D storybook style. A cheerful sunny meadow garden in gentle
turquoise sky, bright soft green grass, lush leaves and white daisies framing
extreme corners. Small friendly golden-orange axolotl MuPi with cream belly,
big shiny eyes and exactly three pink gill branches per side peeks in from lower
right corner, at most 18% canvas width, holding a blank wooden board. Large open
uncluttered light turquoise/mint central area taking 75% for math UI overlay;
leave top and bottom center calm and readable. Warm yellow sunlight in upper
left, subtle rolling hills at far edges. Whimsical, vibrant but gentle children's
learning game, matching the high quality glossy warm mascot reference. NO text,
NO numbers, NO math symbols, NO cars, NO fruit, NO apples, NO countable scattered
toys, NO UI elements. Game objects will be drawn separately and must not be
confused with decoration. Full bleed landscape.

## Garden scene prototype (0.2.0-beta.3)

New original image_gen sprite sheet assets/garden-sprites.png: empty green tree, empty woven basket, one red apple, in three equal square cells. Existing learning-garden.png used only as style reference. Generated sprite sheet background removed with image_gen, then proportionally reduced to at most 1152 × 384 pixels. Display uses CSS viewports; no unrelated fruit appears in decorative props. Existing artwork retained.

## New icon and cover (0.2.0-beta.7)

Original image_gen artwork replacing the earlier procedural icon/cover: cheerful golden MuPi with pink external gills and turquoise backpack, holding one red apple and one blue toy car, with a green tree, curved road and colorful plus/minus/times symbols. Existing learning-garden.png used only as character/style reference. No letters, numbers, product logos or external artwork. Generated square image proportionally resized without cropping to assets/cover.png (512 × 512) and assets/icon.png (192 × 192), PNG without palette reduction. Original generated artwork retained separately.

## Sorting badges (0.2.0-beta.8)

Original local SVG sorting illustrations in sorting.js: radial gradients, shallow shape shadows, glossy colored circles, glossy apples and larger one/two/three-dot markers. No new raster images or external assets. Color/shape/size/quantity remains the sole varying task attribute. Runtime and admin sorting modules share the same source.

## Image sizing for 1.0.0

The original garden background was proportionally reduced from 1672 × 941 to 1279 × 720 using Lanczos resampling and lossless PNG encoding, without cropping or palette reduction. Other packaged raster assets already use display-sized derivatives: cover 512 × 512, icon 192 × 192, garden sprite sheet 1152 × 384. Original motifs and framing retained; no released history rewritten.
