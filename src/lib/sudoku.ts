/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Grid = (number | null)[][];

/**
 * Checks if a number can be placed in a specific cell.
 */
export function isValid(grid: Grid, row: number, col: number, num: number): boolean {
  // Check row
  for (let x = 0; x < 9; x++) {
    if (grid[row][x] === num) return false;
  }

  // Check column
  for (let x = 0; x < 9; x++) {
    if (grid[x][col] === num) return false;
  }

  // Check 3x3 box
  const startRow = row - (row % 3);
  const startCol = col - (col % 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[i + startRow][j + startCol] === num) return false;
    }
  }

  return true;
}

/**
 * Solves the Sudoku grid using backtracking.
 * Returns true if solvable, false otherwise.
 * Modifies the grid in place.
 */
export function solveSudoku(grid: Grid): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === null) {
        for (let num = 1; num <= 9; num++) {
          if (isValid(grid, row, col, num)) {
            grid[row][col] = num;
            if (solveSudoku(grid)) return true;
            grid[row][col] = null;
          }
        }
        return false;
      }
    }
  }
  return true;
}

/**
 * Counts the number of solutions for a given grid.
 * Used to ensure uniqueness.
 */
export function countSolutions(grid: Grid, limit: number = 2): number {
  let count = 0;

  function solve() {
    if (count >= limit) return;

    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (grid[row][col] === null) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(grid, row, col, num)) {
              grid[row][col] = num;
              solve();
              grid[row][col] = null;
              if (count >= limit) return;
            }
          }
          return;
        }
      }
    }
    count++;
  }

  solve();
  return count;
}

/**
 * Generates a full valid Sudoku grid.
 */
export function generateFullGrid(): Grid {
  const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(null));

  function fill(row: number, col: number): boolean {
    if (col === 9) {
      row++;
      col = 0;
    }
    if (row === 9) return true;

    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
    for (const num of nums) {
      if (isValid(grid, row, col, num)) {
        grid[row][col] = num;
        if (fill(row, col + 1)) return true;
        grid[row][col] = null;
      }
    }
    return false;
  }

  fill(0, 0);
  return grid;
}

/**
 * Removes cells from a full grid to create a puzzle with a unique solution.
 */
export function createPuzzle(fullGrid: Grid, targetGiven: number): Grid {
  const puzzle: Grid = fullGrid.map(row => [...row]);
  const cells = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      cells.push([r, c]);
    }
  }
  cells.sort(() => Math.random() - 0.5);

  let removed = 0;
  const targetToRemove = 81 - targetGiven;

  for (const [r, c] of cells) {
    if (removed >= targetToRemove) break;

    const temp = puzzle[r][c];
    puzzle[r][c] = null;

    if (countSolutions(puzzle) === 1) {
      removed++;
    } else {
      puzzle[r][c] = temp;
    }
  }

  return puzzle;
}

/**
 * Identifies all conflicting cells in the current grid.
 */
export function findConflicts(grid: Grid): Set<string> {
  const conflicts = new Set<string>();

  // Check rows
  for (let r = 0; r < 9; r++) {
    const seen = new Map<number, number[]>();
    for (let c = 0; c < 9; c++) {
      const val = grid[r][c];
      if (val !== null) {
        if (seen.has(val)) {
          seen.get(val)!.push(c);
          seen.get(val)!.forEach(col => conflicts.add(`${r},${col}`));
          conflicts.add(`${r},${c}`);
        } else {
          seen.set(val, [c]);
        }
      }
    }
  }

  // Check columns
  for (let c = 0; c < 9; c++) {
    const seen = new Map<number, number[]>();
    for (let r = 0; r < 9; r++) {
      const val = grid[r][c];
      if (val !== null) {
        if (seen.has(val)) {
          seen.get(val)!.push(r);
          seen.get(val)!.forEach(row => conflicts.add(`${row},${c}`));
          conflicts.add(`${r},${c}`);
        } else {
          seen.set(val, [r]);
        }
      }
    }
  }

  // Check boxes
  for (let b = 0; b < 9; b++) {
    const startRow = Math.floor(b / 3) * 3;
    const startCol = (b % 3) * 3;
    const seen = new Map<number, { r: number; c: number }[]>();
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const r = startRow + i;
        const c = startCol + j;
        const val = grid[r][c];
        if (val !== null) {
          if (seen.has(val)) {
            seen.get(val)!.push({ r, c });
            seen.get(val)!.forEach(pos => conflicts.add(`${pos.r},${pos.c}`));
            conflicts.add(`${r},${c}`);
          } else {
            seen.set(val, [{ r, c }]);
          }
        }
      }
    }
  }

  return conflicts;
}
