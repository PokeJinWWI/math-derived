// The "How to use this website" page. Text only: the layout is in main.js.
const r = String.raw;
export default {
  intro: 'Every formula here is built one step at a time, and every number can be changed. You do not need an account, and nothing you do can break it, so try things.',
  demo: r`Move $x$ and watch all three change together. The area, the height of the point and the number are the same thing. Here $r=1.5$ and $s=2.5$. Try to make the area 0, then make it negative.`,
  sections: [
    { name: 'Choose what you see', intro: 'The buttons under the picture show or hide each window. Any mix works, and the site remembers your choice.', items: [
      ['Model', 'The shapes: areas, lengths, triangles and blocks. If a formula has no separate graph, this button is called Picture.'],
      ['Graph', 'The same numbers on axes. It is off when the picture for that step is already a graph. `G` shows or hides it.'],
      ['Algebra', 'The written steps, with a reason for each one.'],
    ] },
    { name: 'Move through a proof', items: [
      ['Next step, Back', 'Go one step at a time. The keys `Right` and `Left` do the same.'],
      ['The yellow slider', 'Drag it slowly to watch one step turn into the next. It works backward too.'],
      ['Play', 'Runs every step with time to read. `Space` starts and stops it.'],
      ['Click a step', 'Goes to that step and its picture.'],
    ] },
    { name: 'See what a word means', items: [
      ['Underlined words', 'Click one, such as “blue strip”, and what it refers to lights up in the algebra, the model and the graph.'],
      ['Letters and terms', 'Click a term in the current step to find it in the picture.'],
      ['Labels', 'Click a label in a picture to find it in the algebra.'],
    ] },
    { name: 'Change the numbers', items: [
      ['Sliders', 'Most have the color of their letter in the formula.'],
      ['Glowing points', 'Drag them, on the model or on the graph.'],
      ['3D pictures', 'Drag the picture to turn it.'],
      ['With your numbers', 'The formula with your slider values put in.'],
    ] },
    { name: 'The other tabs', items: [
      ['Memory aid', 'A quick way to remember the formula. `M` opens it.'],
      ['Connections', 'What the formula comes from, and what it leads to.'],
      ['TI-84', 'Calculator keys that help with it.'],
      ['Watch for', 'Mistakes that cost points.'],
    ] },
    { name: 'Math Board', items: [
      ['What it is', 'A blank board for writing, graphs and 3D solids. Open it from the home page.'],
      ['Your work', 'It saves by itself in this browser. To keep a copy, choose More, then Save to a file.'],
    ] },
    { name: 'Study and Present', items: [
      ['Study', 'Keeps the earlier steps on screen. Best for reading on your own.'],
      ['Present', 'Shows one large step at a time for a projector. `F` fills the screen.'],
    ] },
  ],
  colors: [
    ['wh', 'White', 'The main curve.'],
    ['te', 'Green', 'The point for the current value.'],
    ['re', 'Red', 'A negative value or a negative area.'],
    ['bl', 'Blue', 'The first of two curves. Sine is always blue.'],
    ['ye', 'Yellow', 'The second of two curves. Cosine is always yellow.'],
    ['gy', 'Gray, dashed', 'An asymptote.'],
  ],
};
