# Math, derived

An animated formula sheet for honors precalculus: 11 units and 61 formulas. Each one opens into a step-by-step proof with a picture that moves along with the algebra, and a memory aid.

## Using it

- **Present** is for the projector. It shows one step at a time in large type, and a slide clicker works.
- **Study** is for students. It keeps the earlier steps on screen and works on phones.
- Drag the glowing points or the sliders to change the numbers. Drag empty space to turn a 3D picture.
- **Model**, **Graph** and **Algebra** under the picture show or hide each window, in any mix. The graph is linked to the model, so they change together. Drag the glowing points on either one.
- Click an underlined word, a term or a label to light up what it refers to.
- **How to use this website** explains the controls and what the graph colors mean.
- **Connections** shows what each formula builds on and leads to. **TI-84** has the calculator skills that go with it, and the TI-84 page lists them all.
- The ellipse and hyperbola each have two proofs: a short one from the two-radical template, and the usual textbook one.
- The sum and product of roots also has two proofs: one from the quadratic formula and one with areas.
- **Problem types** shows how to approach 26 kinds of problems, in the chapter order of CPM Precalculus, Third Edition (13 chapters). Each one has a way to recognize it, a plan, a full example with a reason for every step, common mistakes, and links to its formulas. The examples are original.
- **Common mistakes** shows where points get lost, with a graph to fix. **Watch for** lists the ones that go with each formula.
- Rounded numbers follow the AP rule: three decimal places, with zeros kept.
- The home page offers "Continue where you left off". Every step also has its own link, so you can bookmark or share one.
- **Math Board** is a whiteboard for writing, graphs and 3D solids. It reads handwritten equations and labels with a small model that runs on the student's own computer. It downloads about 36 MB from this site the first time something is read. There is no AI service, account or key, and nothing a student writes is sent anywhere. A student's board is saved in their own browser.
- **To-do list** (linked on the home page) shows what is still being worked on. Edit it in `src/content/todo.js`.

| Key | What it does |
| --- | --- |
| Right / Page Down | Next step |
| Left / Page Up | Previous step |
| Space | Play or pause |
| M | Memory aid |
| G | Show or hide the linked graph |
| F | Full screen |

A student's place is saved in their own browser. There are no accounts, and nothing is sent anywhere.

## Running it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

`npm test` checks every formula numerically and test-draws every picture. `npm run build` makes the finished site in `dist/`.

## Publishing on GitHub Pages

1. Create a repository on GitHub and push this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and run "Publish to GitHub Pages" again if its first run failed before step 2.

The site appears at `https://<your-username>.github.io/<repository-name>/`. Later pushes to `main` update it.

## Changing or adding a formula

Each unit is one file in `src/content/`. A formula lists its equation (`tex`), assumptions (`assume`), sliders (`params`), proof steps (`steps`), picture (`draw`), memory aid (`memory`) and numeric checks (`checks`). The linked graphs are in `graphs.js`, listed by the formula's address name. Links between formulas are in `connections.js`, and calculator skills are in `calculator.js`. To change the wording, edit the text in `steps` or `memory`. The drawing commands are in `src/pen.js`. To make words clickable, write `[[front corner|rs]]` in a step and draw that part inside `g.as('rs', () => ...)`. Color words and math are clickable without any setup.

Problem types are in `src/content/problems/`, grouped by chapter. Each one lists its chapters (`ch`), how to recognize it (`spot`), the `idea`, the `plan`, the question (`ask`), the worked `steps`, common mistakes (`watch`), related `formulas`, and `checks` that test the answers. Write your own problems here. Do not copy them from the textbook.

### Updating Math Board

`board/` is a copy of the Math Board app, so don't edit it here. Change the app itself, then run `npm run board:update`. It copies the app from `../blackboard_mathtool` with its offline reader, takes out everything that talks to an AI service, and stops without changing anything if it can't do that cleanly.

The reader in `board/reader/` is TeXlet, which is under AGPL-3.0 (see `board/reader/LICENSE` and `NOTICE`). So the board has to come with its source code: keep this repository public, and keep **Reader license and source** in the board's menu.

### Reviewing

While `npm run dev` is running, `http://localhost:5173/test/review.html?u=5` shows every step of a unit on one page. For a problem type, use its address name: `?f=graph-a-polar-equation`.
