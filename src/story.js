// shots: [x, y, z, lookHeight, seconds]. next: null means wait for the visitor.
export const SCENES = {
  intro: { line: 'Beyond the stars, beyond the worlds we know, there exists a place where Christmas magic lives…', shots: [[-12, 9, 28, 4, 9]], next: 'tree' },
  tree: { line: 'But this year, something was missing. The light that once filled the universe had fallen silent.', shots: [[-8, 2.5, 8, 2.8, 5], [4, 6.5, 9, 5, 5]], next: 'star' },
  star: { line: 'Every little light makes a difference…', shots: [[0, 4.2, 12, 3.6, 2]] },
  awaken: { line: 'And with one little spark… the magic began to return.', shots: [[0, 5, 17, 3.2, 7]], next: 'santa' },
  santa: { line: 'And just when the universe needed him most… the one and only Santa Claus arrived.', shots: [[3, 7, 20, 4, 8], [4, 3, 14, 2, 8]], next: 'gift' },
  gift: { line: 'There’s something waiting for you…', shots: [[-1, 2.8, 11, 1.5, 2.5]] },
  opened: { line: 'The greatest magic of Christmas isn’t found in presents. It’s found in the joy we share.', shots: [[-1, 3.2, 10, 1.8, 8]], next: 'celebrate' },
  celebrate: { line: 'May your universe always be filled with wonder.', shots: [[0, 5, 18, 3.2, 7]] },
}
