# Doi Pata · দই পাতা

[Play Doi Pata in your browser](https://tanzir71.github.io/doi-pata/)

Start at Shapla Chottor in Chelopara and make doi, a sweet yogurt, in a wide iron pan called a *karai*. Cover the pots overnight, keep a spoonful of the best batch as tomorrow’s starter and load the two trays. Cross the Karatoya on foot and find Fateh Ali Bazar and Satmatha. The bamboo pole across your shoulder is a *bhar*. Turn too sharply or hit a speed breaker and the trays swing. An uneven load pulls harder on one shoulder.

## Your first night and morning

Choose **New run**, pick a maker and light the first fire. Choose a batch and press **Space** when the pan asks for attention. Take it off with **E** in the thickness band. For sweet doi, press **E** again to stop the colour. Hold **G** to fan and add the starter with **B** at 40–46°C. Top up the pots with **Space** and pick the cover for the night.

At dawn, lift the domes and load the bhar. Use **WASD** or the **arrow keys** to move, **Shift** to speed up, **Space** to steady the load and **E** to set it down or lift it. On a phone, drag the stick on the left and use the pads on the right. Press **C** to change prices, **Enter** to serve and **T** for a taste. **Esc** pauses the game. Your browser keeps two rotating local saves.

## Finding buyers

Open the town chart with **M** to find another pitch or take a rickshaw. Set down the bhar and let someone read your prices. **Enter** hands over a matching pot. If you run out of a kind, tap another pot of the same size to offer it instead. For travel orders, press **Space** as the marker crosses each of the three knots.

Choose **Pause → Count the tin** to finish early. Save a PNG of your results, then visit the tea stall to choose tomorrow’s plan. Put some of the takings aside for the milk bill at the end of every eight-day month. Three short months end a run.

## Playing offline

The first visit downloads the game for offline play in browsers that support service workers. Use the same browser and device to resume. **Past runs** lets you export a backup and import completed scores. Importing keeps the game currently in progress. If browser storage is blocked, progress lasts only until you close or reload the page.

## About me

I'm [Tanzir Rahman](https://tanziro.com/). I make browser games about places and the work people do there. In Doi Pata, I wanted you to feel the weight of a morning's work on the walk to market. The same bump that barely moves a balanced bhar can cost you a pot on the way back.

## Development

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev` for local development. `npm run build` type-checks the source and writes a static site to `docs/`. GitHub Pages serves that directory from `main`.

After a build, `npm test` runs the simulation and balance checks. `npm run test:routes` checks ten walks. Install the Chromium browser for Playwright with `npx playwright install chromium` before running `npm run test:browser`, `npm run test:streets`, `npm run test:day` and `npm run test:destinations`. The browser checks serve the built game from a subfolder.

Bogura's streets are shortened and some lanes are omitted. The characters and businesses are fictional. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). See the [derived map](public/world/) and [credits](handover/credits.md).
