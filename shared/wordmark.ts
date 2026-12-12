/*
 * ZURU wordmark on a pixel grid, in the style of tall blocky arcade lettering.
 * '#' = filled cell. Letters are 6x10 with a one-cell gap; the star is a 7x7 sparkle.
 */
const Z = ['######', '######', '....##', '...###', '..###.', '.###..', '###...', '##....', '######', '######']
const U = ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '######', '.####.']
const R = ['#####.', '######', '##..##', '##..##', '######', '#####.', '##.##.', '##..##', '##..##', '##..##']
const STAR = ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...']

export const WORD_H = 10
const letters = [Z, U, R, U]

/** Cells as [x, y] for the letters and the star. */
export function wordmarkCells() {
  const word: [number, number][] = []
  let x0 = 0
  for (const l of letters) {
    l.forEach((row, y) => [...row].forEach((c, x) => c === '#' && word.push([x0 + x, y])))
    x0 += 7
  }
  const star: [number, number][] = []
  const sx = x0 // one-cell gap already included
  STAR.forEach((row, y) => [...row].forEach((c, x) => c === '#' && star.push([sx + x, y - 1])))
  return { word, star, width: sx + 7, height: WORD_H, top: -1 }
}

/** One SVG path per group: a unit square per cell. */
export const cellsPath = (cells: [number, number][]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')
