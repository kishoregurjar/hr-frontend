export const GAME_RULES = {
  zip: {
    title: "How To Play Zip",
    steps: [
      "Start by clicking and dragging from the number <b>1</b> checkpoint.",
      "Drag through the grid to connect numbers in strict ascending order (1, 2, 3...).",
      "Movement is strictly horizontal or vertical between adjacent cells.",
      "You <b>cannot cross black wall barriers</b>.",
      "Every single cell in the grid must be visited exactly once to complete the puzzle.",
      "Drag backwards onto an existing path step to rewind/undo.",
    ],
  },
  tango: {
    title: "How To Play Tango",
    steps: [
      "Fill every grid cell using <b>Sun (🟡)</b> and <b>Moon (🌙)</b> symbols.",
      "Each <b>row</b> and <b>column</b> must have an equal number of Suns and Moons (e.g. 2 & 2 in 4x4, 3 & 3 in 6x6, 4 & 4 in 8x8).",
      "No <b>3 consecutive identical symbols</b> are allowed horizontally or vertically.",
      "Shaded/bordered cells are pre-filled clues and cannot be modified.",
      "Click or tap an empty cell to cycle: <b>Empty → Sun (🟡) → Moon (🌙) → Empty</b>.",
      "<b>✖️ Red × badge:</b> The two touching cells must contain <b>different</b> symbols.",
      "<b>🟰 Green = badge:</b> The two touching cells must contain the <b>same</b> symbol.",
    ],
  },
  sudoku: {
    title: "How To Play Mini Sudoku",
    steps: [
      "Fill empty cells with digits from <b>1 to 6</b>.",
      "Each <b>row</b> must contain unique numbers from 1 to 6.",
      "Each <b>column</b> must contain unique numbers from 1 to 6.",
      "Each <b>2x3 rectangular block</b> must contain unique numbers from 1 to 6.",
      "Conflicting cells are automatically highlighted in red.",
      "Use the number pad below or keyboard numbers (1-6) to input values.",
    ],
  },
  mahjong: {
    title: "How To Play Mahjong",
    steps: [
      "Identify two tiles with <b>identical designs</b>.",
      "Tiles can match if they are <b>adjacent</b> or have an <b>unblocked straight line of sight</b> in the same row or column.",
      "You can also <b>slide tiles</b> towards empty spaces to align matching pairs.",
      "Quick successive matches trigger <b>Combo Multipliers</b> for higher scores!",
      "Use <b>Hint</b> to highlight an available match, or <b>Shuffle</b> when stuck.",
      "Clear all tiles from the board to achieve 100% completion!",
    ],
  },
  nqueens: {
    title: "How To Play Queens",
    steps: [
      "Your goal is to have <b>exactly one 👑 (Queen)</b> in each <b>row, column, and color region</b>.",
      "Tap once to place <b>✕</b> and tap twice for <b>👑</b>. Use <b>✕</b> to mark where 👑 cannot be placed.",
      "Two 👑 <b>cannot touch each other, not even diagonally</b>.",
      "The entire board starts completely empty. Plan your moves carefully!",
      "Place all required Queens with zero conflicts to complete the puzzle.",
    ],
  },
  pipe: {
    title: "How To Play Pipe Puzzle",
    steps: [
      "Swap movable <b>blue-grey pipe tiles</b> to connect the dark navy <b>Start</b> and <b>End</b> tiles.",
      "Tap or drag one movable pipe tile onto another movable pipe tile to swap their positions.",
      "Tiles <b>never rotate</b> — align their existing straight or corner openings.",
      "Dark navy Start/End tiles and light-grey empty tiles are <b>fixed</b> and cannot be moved.",
      "Complete each continuous pipe connection before the countdown timer reaches zero.",
    ],
  },
  summerge: {
    title: "How To Play Sum Merge",
    steps: [
      "Tap or drag any tile onto an <b>up, down, left, or right</b> neighbour with the same number.",
      "Dragging tile A onto B stores the <b>doubled sum</b> in B and leaves A empty.",
      "<b>No diagonals or sliding:</b> Empty gaps stay empty across the board.",
      "On Hard/Expert boards, a <b>×2 wildcard</b> doubles any adjacent number tile.",
      "Keep merging until only <b>1 single tile</b> remains on the board.",
    ],
  },
  sliding: {
    title: "How To Play Sliding Puzzle",
    steps: [
      "Arrange numbered tiles from <b>1 to N²−1</b> in ascending row-by-row order with the blank space in the bottom-right corner.",
      "Click or tap any tile in the <b>same row or column</b> as the blank space to slide it.",
      "Clicking further along the row/column triggers a <b>multi-tile slide</b> in a single move.",
      "You can also use <b>Arrow keys</b> on desktop or <b>swipe</b> on touch screens.",
      "Tiles highlighted with a ring are already in their correct position.",
    ],
  },
};
