# MuPi-Wochenplan artwork

The cover was generated with the built-in image_gen tool. Character/style reference: the previously generated MuPi-Escape cover. The commercial magnetic-board pictures supplied by the user informed the interaction concept only; their illustrations and logos are not included.

Prompt: Create an original square children's app cover titled exactly “MuPi-Wochenplan”. Reference image is ONLY for MuPi character and polished bright soft 3D storybook style; do not copy kindergarten gate or escape theme. Golden-orange axolotl MuPi with cream belly, three pink external gill branches each side, huge shiny kind eyes, no clothes or backpack, smiles beside a friendly magnetic weekly planner board. MuPi holds a large rounded turquoise magnet tile with a yellow sun. Background a warm friendly playroom, plant leaves and soft daylight. Wooden-framed cream-white magnet board has seven broad pastel colored vertical columns with a few LARGE simple pictorial magnet tiles: playground slide, house, swimming pool, birthday cake, grandma portrait. No small text, no legible weekday words, no numbers. Big readable playful wooden sign at top with exact text “MuPi-Wochenplan”. Warm turquoise, peach, butter yellow, mint, lilac, bright but not cluttered. Strong simple composition readable as app icon, full-bleed square, no watermark, no product logos.

The original fallback illustrations and UI symbols in art.js are local SVG drawings. The 35 displayed magnets now use a generated local sprite atlas (assets/magnets.png; identical admin copy under admin/magnet-art/). The atlas is shown through per-magnet viewports; the original composition and aspect ratio are preserved. The board and background are CSS, not a photograph of the reference product. User-uploaded magnets are optional owner-provided content and are not redistributed in the package.


## Magnet atlas (beta 4)

Generated with the built-in image_gen tool, using the app cover as style reference. A single seven-column, five-row sheet of 35 front-facing rounded pastel toy magnets. Row-major order matches model.js builtin magnet IDs. Large raised 3D pictograms: kindergarten, school, breakfast, meal, toothbrushing, bed, tidy basket, broom, mother, father, grandma, grandpa, family, visit, doctor, dentist, hairdresser, calendar, playground, friends, swimming, football, bicycle, crafts, book, music, dancing, park, baking, media, birthday, holiday, outing, star, Christmas. No text, numbers, product logos or watermark.

## Size optimization (beta 7)

Only proportional resizing, without cropping, redrawing or palette reduction: magnet atlas 1484 x 1060 to 896 x 640 (about 128 pixels per tile), cover 1254 x 1254 to 512 x 512. Files remain PNG; runtime and admin atlas copies are identical. The CSS viewport coordinates remain expressed in the original coordinate system as percentages.

## Additional magnet atlas (beta 11)

28 new original generated clay-style illustrations, created with image_gen using the existing atlas only as style reference. No commercial reference artwork copied. New atlas assets/magnets-extra.png and identical admin/magnet-art/magnets-extra.png: seven columns by four rows, proportionally resized from 1659 × 948 to 896 × 512, no cropping or palette reduction. Existing artwork unchanged. Row-major subjects: Kochen, Einkaufen, Hände waschen, Pflanzen gießen, Müll entsorgen, Großeltern besuchen, Geschwisterzeit, Babysitter, Mama bei der Arbeit, Papa bei der Arbeit, Kinderarzt, Logopädie, Ergotherapie, Musikunterricht, Kinderturnen, Zoo, Bücherei, Kino, Wandern, Reiten, Übernachten, Ostern, Karneval, Halloween, Nikolaus, Ferien, Spazieren gehen, Restaurant.

## Football magnet atlas (1.1.0-beta.7)

Original image generated with the built-in image_gen tool, saved as assets/magnets-football.png and identical admin/magnet-art/magnets-football.png. One 5-column, 4-row atlas, 19 team-inspired shirts with a football and one unused cell. Reduced proportionally from 1402 x 1122 to 800 x 640 pixels without cropping, redrawing or palette reduction. Team list: Bundesliga official club overview, season 2026/27, https://www.bundesliga.com/de/bundesliga/clubs . No official crests, sponsors or claim of exact season kit reproduction. Names are rendered by the app.

Prompt: One aligned 5x4 regular atlas of rounded glossy pastel soft-clay 3D toy magnets, front-facing centered football shirt and small ball, generous padding, white gutters, no text, numbers, logos or sponsors. Row-major subjects/colors: Augsburg white/red/green; Union red/white sleeves; Bremen green/white collar; Dortmund yellow/black sleeves; Elversberg white/black collar; Frankfurt black/red stripe; Freiburg red/black stripes; Hamburg white/red collar/blue trim; Hoffenheim royal blue/white; Cologne white/red shoulders; Leipzig white/red shoulders; Leverkusen red/black sleeves; Mainz red/white collar; Gladbach white/black/green stripe; Bayern red/white pinstripes; Paderborn blue/black stripes; Schalke blue/white trim; Stuttgart white/red chest band; Germany white/black shoulders/red/gold trim; unused mint tile. Fully visible, equally scaled subjects, no people, no photographic fabric texture.

## Public release: team magnets

The public release includes only the original generated shirt-and-ball atlas.
No official club or association logos are distributed. Team names and stable
magnet IDs remain unchanged; existing planned entries remain compatible.

## Subject magnet atlas (1.3.0-beta.1)

Generated with the built-in image_gen tool as one 4×4 regular atlas of original soft-clay 3D rounded pastel school subject magnets. Proportionally resized to 640×640 pixels, without cropping, redrawing or palette reduction. Saved as assets/magnets-school.png and identical admin/magnet-art/magnets-school.png. Existing art unchanged.

Prompt: A square 4-column, 4-row atlas of raised glossy colorful toy magnets, consistent front view and scale, white narrow grid gutters, fully contained objects, no text, digits, logos or people. Row-major subjects: German red book and pencil; mathematics abacus and geometric blocks; elementary science globe, leaf and magnifying glass; English red London double-decker bus and blue book; PE soccer ball and sneakers; art palette and brush; music drum and notes; religion little church; ethics two speech bubbles and heart; handicrafts hammer, block and ruler; textile crafts yarn and knitting needles; computing laptop with colored blocks; learning support puzzle and star; activity club kite and craft blocks; homework exercise book and pencil; break apple, sandwich and lunchbox. Bright warm colors, readable small silhouettes, tactile 3D look, no overlap between cells.
