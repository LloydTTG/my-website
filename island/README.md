# The island

The home page is `index.html`. Everything it needs is in this folder.
There is no build step: change a file, refresh, done.

## Add a place

Two level plots are already kept clear on the island: `PLOTS.meadow` and
`PLOTS.ridge`.

1. Put a `.glb` model in this folder, for example `robot.glb`.
2. In `places.js`, add one line inside `PLACES`:

   ```js
   robots: onPlot(PLOTS.meadow, { label: 'Robots', href: 'robots.html', model: 'robot.glb', height: 14 }),
   ```

The island stands the model on its plot, lights it with the rest of the
map, and gives it a diamond that opens the page. If the model is missing,
only that plot stays empty.

For more than two, add another plot to `PLOTS`. Pick a spot that is not
behind something else when seen from the north, and check it on a phone too.

To give a place its own moment in the opening show or a stop on the tour,
give it an `on` or `go` value in `places.js`, a caption in `index.html`,
a stop in `glide.js`, and for the tour, camera keys in `flight.js`.

## Change something else

| What | Where |
| --- | --- |
| The words on screen | `index.html`, the `<section class="say">` blocks |
| Lifts on the gym boards | The `lift_prs` table in Supabase. `lifts.json` is only used when the table cannot be read or is empty. Both have `lift`, `weight_kg`, `reps`, `achieved_on` |
| Where a place stands | `places.js` |
| Camera path and time of day | `flight.js` |
| Where a tap stops, and how fast the camera travels | `STOPS`, `SPEED` and `TURN` in `glide.js` |
| How much detail phones and laptops get | `QUALITY` in `places.js` |
| Picture shown when the link is shared | `preview.jpg`, 1200 by 630 |

`world.js` starts with a list of what every other file does.
