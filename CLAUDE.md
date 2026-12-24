# Math, derived: notes for every session

A static teaching site (JavaScript, three.js, KaTeX, Vite). It covers honors precalculus now, and the user plans to expand it to other math courses, so keep the name and general pages free of "precalculus" where they do not mean that course. `README.md` explains how it works and how to run it.

## What the user wants this site to be

- **Show the beauty of mathematics.** Bring out its aesthetics, patterns and coincidences: two pictures that turn out to be the same, terms that cancel, a shape that fits exactly. When a proof has a moment like that, let the picture show it and say it in one plain sentence.
- **Modern, almost sci-fi or futuristic.** It should look clearly different from the math tools of ten years ago.
- **A good experience just to look through,** even for someone who is not studying a formula.
- The user will give more detail on the visual direction later. Until then, keep the current look and do not redesign the site on your own. Style never comes before clear, correct math.

## How to explain things

- **Graph, model and algebra together** is the best way to understand something. If a proof has sliders and a picture that is not a graph, give it a linked graph in `src/content/graphs.js` when there is a natural one.
- Plain words that point at what is on screen. A tired student should not be able to misread them. For example, say "after the equals sign", not "the right side", when a picture also has a right side.
- **Graph colors:** white is the main curve, teal is the point for the current value, red is a negative value or a negative area, blue and yellow are two curves being compared (sine is always blue, cosine yellow), gray dashed is an asymptote. A point that marks a slider keeps the slider's color. The list for users is in `src/content/howto.js`.
- **Show negative lengths and areas** (red, pointing the other way) when a slider can reach them, so the model matches the graph below the x-axis.
- **Words connect to pictures.** When a step names a part ("the front corner"), make it clickable with `[[front corner|rs]]` and name the shape with `g.as('rs', ...)`, so it lights up in the algebra, the model and the graph.
- A part keeps its size when another value changes. For example, the r by s corner never depends on x.
- The user wants visual freedom: the model, the graph and the algebra can each be hidden.
- One quantity is one shape and one color, the same in the algebra, the model and the graph. No stray lines inside a shape that stands for one quantity.
- An area proof must look flat, so nobody takes it for a volume proof.
- More than one proof is welcome. Lead with the one that builds on what students already know.

## Class rules

- No notation or methods beyond the course, even if correct (tests enforce part of this).
- Rounded values keep three decimals, zeros included. Use ≈ for rounded values.
- Graphs need axis names, an even number scale, and dashed asymptotes with their equations.

## Working here

- Run `npm test` and `npm run build`. Look at each changed step at phone (375x812) and projector (1920x1080) size, at slider extremes, and halfway between steps (`test/review.html`).
- `board/` is Math Board for students, copied from `../blackboard_mathtool` by `npm run board:update`, with everything except the AI service (Groq) and its helper. The user chose to keep the offline handwriting reader (`board/reader/`), which runs on the student's computer. **The user's rule:** anything that uses generative AI through an API goes only in `../blackboard_mathtool`, and everything else goes in both. Never edit `board/` by hand, and never add an AI service or keys to this site.
- Publishing is the user's step. Do not commit, push or publish unless asked.
