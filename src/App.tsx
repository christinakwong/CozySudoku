/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, RotateCcw, CheckCircle2, Trophy, Grid3X3, Pencil, PencilOff, Home, X, Pause, Play } from 'lucide-react';
import { 
  generateFullGrid, 
  createPuzzle, 
  findConflicts, 
  type Grid 
} from './lib/sudoku';
import { cn } from './lib/utils';

type Difficulty = 'Easy' | 'Moderate' | 'Hard' | 'Master';

const DIFFICULTY_SETTINGS: Record<Difficulty, number> = {
  Easy: 42,
  Moderate: 38,
  Hard: 31,
  Master: 24,
};

export default function App() {
  const [gameState, setGameState] = useState<'title' | 'playing'>('title');
  const [notes, setNotes] = useState<Set<number>[][]>(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set())));
  const [inputMode, setInputMode] = useState<'answer' | 'notes'>('answer');
  const [isHomeMenuOpen, setIsHomeMenuOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [grid, setGrid] = useState<Grid>(Array.from({ length: 9 }, () => Array(9).fill(null)));
  const [initialGrid, setInitialGrid] = useState<Grid>(Array.from({ length: 9 }, () => Array(9).fill(null)));
  const [solution, setSolution] = useState<Grid>(Array.from({ length: 9 }, () => Array(9).fill(null)));
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [timer, setTimer] = useState(0);
  const [showTimer, setShowTimer] = useState(true);
  const [isGameWon, setIsGameWon] = useState(false);
  const [conflicts, setConflicts] = useState<Set<string>>(new Set());
  const [checkedCells, setCheckedCells] = useState<Set<string>>(new Set());
  const [showWinMessage, setShowWinMessage] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startNewGame = useCallback((diff: Difficulty = difficulty) => {
    const fullGrid = generateFullGrid();
    const puzzle = createPuzzle(fullGrid, DIFFICULTY_SETTINGS[diff]);
    
    setSolution(fullGrid);
    setInitialGrid(puzzle.map(row => [...row]));
    setGrid(puzzle.map(row => [...row]));
    setNotes(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set())));
    setDifficulty(diff);
    setTimer(0);
    setIsPaused(false);
    setIsGameWon(false);
    setConflicts(new Set());
    setCheckedCells(new Set());
    setSelectedCell(null);
    setShowWinMessage(false);
    setGameState('playing');
  }, [difficulty]);

  const restartCurrentGame = useCallback(() => {
    setGrid(initialGrid.map(row => [...row]));
    setNotes(Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set())));
    setTimer(0);
    setIsGameWon(false);
    setConflicts(new Set());
    setCheckedCells(new Set());
    setSelectedCell(null);
    setShowWinMessage(false);
    setIsPaused(false);
  }, [initialGrid]);

  // Initialize game on load - removed to show title screen first
  // useEffect(() => {
  //   startNewGame('Easy');
  // }, []);

  // Timer logic
  useEffect(() => {
    if (!isGameWon && !isPaused && gameState === 'playing') {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isGameWon, isPaused, gameState]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCellClick = (r: number, c: number) => {
    if (isGameWon || isPaused) return;
    setSelectedCell({ r, c });
    setCheckedCells(new Set());
  };

  const updateCellValue = useCallback((val: number | null) => {
    if (!selectedCell || isGameWon || isPaused) return;
    const { r, c } = selectedCell;
    if (initialGrid[r][c] !== null) return; // Cannot edit given cells

    if (inputMode === 'notes' && val !== null) {
      const newNotes = [...notes.map(row => row.map(cell => new Set(cell)))];
      if (newNotes[r][c].has(val)) {
        newNotes[r][c].delete(val);
      } else {
        newNotes[r][c].add(val);
      }
      setNotes(newNotes);
      return;
    }

    const newGrid = grid.map(row => [...row]);
    // Toggle logic: if same value, clear it
    newGrid[r][c] = grid[r][c] === val ? null : val;
    setGrid(newGrid);

    // Clear notes for this cell when an answer is filled
    if (newGrid[r][c] !== null) {
      const newNotes = [...notes.map(row => row.map(cell => new Set(cell)))];
      newNotes[r][c].clear();
      setNotes(newNotes);
    }

    // Update conflicts
    const newConflicts = findConflicts(newGrid);
    setConflicts(newConflicts);

    // Check for win
    const isFull = newGrid.every(row => row.every(cell => cell !== null));
    if (isFull && newConflicts.size === 0) {
      // Final check against solution to be absolutely sure
      const isCorrect = newGrid.every((row, rIdx) => 
        row.every((cell, cIdx) => cell === solution[rIdx][cIdx])
      );
      if (isCorrect) {
        setIsGameWon(true);
        setShowWinMessage(true);
      }
    }
  }, [selectedCell, grid, initialGrid, isGameWon, solution]);

  const updateNoteValue = useCallback((val: number) => {
    if (!selectedCell || isGameWon || isPaused) return;
    const { r, c } = selectedCell;
    if (initialGrid[r][c] !== null) return;
    if (grid[r][c] !== null) return; // Can't add notes if there's an answer

    const newNotes = [...notes.map(row => row.map(cell => new Set(cell)))];
    if (newNotes[r][c].has(val)) {
      newNotes[r][c].delete(val);
    } else {
      newNotes[r][c].add(val);
    }
    setNotes(newNotes);
  }, [selectedCell, isGameWon, initialGrid, grid, notes]);

  // Keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameWon || isHomeMenuOpen || isPaused) return;
      if (e.key >= '1' && e.key <= '9') {
        updateCellValue(parseInt(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        updateCellValue(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [updateCellValue, isGameWon, isHomeMenuOpen]);

  const handleCheck = () => {
    const incorrect = new Set<string>();
    grid.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell !== null && cell !== solution[r][c]) {
          incorrect.add(`${r},${c}`);
        }
      });
    });
    setCheckedCells(incorrect);
  };

  const isHighlighted = (r: number, c: number) => {
    if (!selectedCell) return false;
    const { r: sr, c: sc } = selectedCell;
    if (r === sr && c === sc) return false; // Selected cell has its own style
    
    // Row, Col, or Box highlight
    const sameRow = r === sr;
    const sameCol = c === sc;
    const sameBox = Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3);
    
    return sameRow || sameCol || sameBox;
  };

  const getNumberCounts = () => {
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 9; i++) counts[i] = 0;
    grid.forEach(row => row.forEach(cell => {
      if (cell !== null) counts[cell]++;
    }));
    return counts;
  };

  const numberCounts = getNumberCounts();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-2 sm:p-4 font-sans overflow-hidden">
      {/* Background Decoration */}
      <div className="fixed top-4 left-4 opacity-10 pointer-events-none">
        <Grid3X3 size={80} className="text-[#D9CDC1]" />
      </div>
      <div className="fixed bottom-4 right-4 opacity-10 pointer-events-none rotate-180">
        <Grid3X3 size={80} className="text-[#D9CDC1]" />
      </div>

      <div className="w-full max-w-md bg-white/50 backdrop-blur-sm rounded-3xl p-4 sm:p-6 shadow-xl shadow-[#E2DCD5]/50 border border-white/80">
        {gameState === 'title' ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-4 bg-[#E6DED8] rounded-2xl mb-6">
              <Grid3X3 size={48} className="text-[#4A4A4A]" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-[#4A4A4A] mb-2">Cozy Sudoku</h1>
            <p className="text-[#6B6B6B] mb-12">Choose your difficulty to begin</p>
            
            <div className="grid grid-cols-1 gap-3 w-full max-w-xs">
              {(['Easy', 'Moderate', 'Hard', 'Master'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  onClick={() => startNewGame(diff)}
                  className="w-full py-4 rounded-2xl text-lg font-medium transition-all duration-200 border bg-white text-[#4A4A4A] border-[#E2DCD5] hover:bg-[#E6DED8] hover:border-[#D9CDC1] shadow-sm"
                >
                  {diff}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowTimer(!showTimer)}
              className="mt-12 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-[#E2DCD5] bg-white text-[#6B6B6B] hover:bg-[#F9F6F0] transition-all active:scale-95"
            >
              <Timer size={16} className={cn(showTimer ? "text-[#4A4A4A]" : "text-[#9E9E9E]")} />
              <span>Timer: {showTimer ? 'On' : 'Off'}</span>
            </button>
            <p className="mt-4 text-[10px] text-[#9E9E9E] uppercase tracking-widest font-medium">A peaceful challenge awaits</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <header className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setGameState('title')}
                  className="p-1.5 bg-[#E6DED8] rounded-lg hover:bg-[#D9CDC1] transition-colors"
                >
                  <Grid3X3 size={18} className="text-[#4A4A4A]" />
                </button>
                <div className="flex flex-col">
                  <h1 className="text-lg font-bold leading-none text-[#4A4A4A]">Cozy</h1>
                  <span className="text-xs text-[#6B6B6B]">Sudoku</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {showTimer && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm border border-[#E2DCD5]">
                    <Timer size={14} className="text-[#6B6B6B]" />
                    <span className="font-mono text-base font-medium text-[#4A4A4A]">{formatTime(timer)}</span>
                  </div>
                )}
                <button
                  onClick={() => setIsPaused(true)}
                  className="p-1.5 bg-white border border-[#E2DCD5] rounded-full text-[#6B6B6B] hover:text-[#4A4A4A] hover:bg-[#E6DED8] transition-all active:scale-95"
                  title="Pause"
                >
                  <Pause size={14} />
                </button>
              </div>
            </header>

            {/* Grid Container */}
            <div className="relative aspect-square w-full mx-auto mb-4">
              <div className="grid grid-cols-9 grid-rows-9 w-full h-full border-2 border-[#D9CDC1] rounded-xl overflow-hidden shadow-inner bg-[#D9CDC1]/20">
                {grid.map((row, rIdx) => 
                  row.map((cell, cIdx) => {
                    const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                    const isGiven = initialGrid[rIdx][cIdx] !== null;
                    const isConflict = conflicts.has(`${rIdx},${cIdx}`);
                    const isCheckedWrong = checkedCells.has(`${rIdx},${cIdx}`);
                    const highlighted = isHighlighted(rIdx, cIdx);

                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        onClick={() => handleCellClick(rIdx, cIdx)}
                        className={cn(
                          "relative flex items-center justify-center text-lg sm:text-xl font-medium cursor-pointer transition-all duration-150 border-[0.5px] border-[#D9CDC1]/50",
                          // Grid lines for 3x3 boxes
                          cIdx % 3 === 2 && cIdx !== 8 && "border-r-2 border-r-[#D9CDC1]",
                          rIdx % 3 === 2 && rIdx !== 8 && "border-b-2 border-b-[#D9CDC1]",
                          // Backgrounds
                          !isSelected && !highlighted && (isGiven ? "bg-[#F9F6F0]" : "bg-white"),
                          highlighted && "bg-[#ECDFDF]/30",
                          isSelected && "bg-[#E6DED8] shadow-inner",
                          // Text Colors
                          isGiven ? "text-[#4A4A4A] font-bold" : "text-[#6B6B6B]",
                          isConflict && "text-[#F4BFBF] bg-[#F4BFBF]/10",
                          isCheckedWrong && "text-red-400"
                        )}
                      >
                        {cell !== null ? cell : (
                          <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5 pointer-events-none">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                              <div key={n} className="flex items-center justify-center text-[8px] leading-none text-[#9E9E9E]">
                                {notes[rIdx][cIdx].has(n) ? n : ''}
                              </div>
                            ))}
                          </div>
                        )}
                        {isCheckedWrong && (
                          <div className="absolute bottom-1 w-4 border-b-2 border-dotted border-red-400" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pause Overlay */}
              <AnimatePresence>
                {isPaused && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 bg-[#F9F6F0]/80 backdrop-blur-md rounded-xl flex flex-col items-center justify-center gap-6"
                  >
                    <div className="p-4 bg-white rounded-full shadow-lg border border-[#E2DCD5]">
                      <Pause size={32} className="text-[#4A4A4A]" />
                    </div>
                    <div className="text-center">
                      <h2 className="text-2xl font-bold text-[#4A4A4A] mb-1">Game Paused</h2>
                      <p className="text-[#6B6B6B]">Take a deep breath...</p>
                    </div>
                    <button
                      onClick={() => setIsPaused(false)}
                      className="flex items-center gap-2 px-8 py-3 bg-[#4A4A4A] text-white rounded-full font-bold shadow-lg hover:bg-[#333333] transition-all active:scale-95"
                    >
                      <Play size={20} fill="currentColor" />
                      Resume
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Win Message Overlay */}
              <AnimatePresence>
                {isGameWon && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-[#4A4A4A]/40 backdrop-blur-sm"
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 20 }}
                      className="relative w-full max-w-xs bg-white rounded-3xl p-8 shadow-2xl border border-[#B8D1C2] text-center"
                    >
                      <div className="w-16 h-16 bg-[#DCE8E0] rounded-full flex items-center justify-center mx-auto mb-4">
                        <Trophy size={32} className="text-[#4A7C59]" />
                      </div>
                      <h2 className="text-2xl font-bold text-[#4A4A4A] mb-2">PUZZLE COMPLETED</h2>
                      <p className="text-[#6B6B6B] mb-8">Well done! You've mastered this challenge.</p>
                      
                      <div className="flex flex-col gap-3">
                        <button
                          onClick={() => startNewGame(difficulty)}
                          className="w-full py-3 px-4 rounded-xl bg-[#4A4A4A] text-white font-bold hover:bg-[#333333] transition-colors flex items-center justify-center gap-2"
                        >
                          <RotateCcw size={18} />
                          New Game
                        </button>
                        <button
                          onClick={restartCurrentGame}
                          className="w-full py-3 px-4 rounded-xl bg-[#F9F6F0] text-[#4A4A4A] font-medium hover:bg-[#E6DED8] transition-colors"
                        >
                          Restart Game
                        </button>
                        <button
                          onClick={() => {
                            setGameState('title');
                            setIsGameWon(false);
                          }}
                          className="w-full py-3 px-4 rounded-xl bg-white border border-[#E2DCD5] text-[#6B6B6B] font-medium hover:bg-[#F9F6F0] transition-colors flex items-center justify-center gap-2"
                        >
                          <Home size={18} />
                          Title Page
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-col gap-4">
              {/* Number Pads */}
              <div className="flex flex-col gap-2">
                {/* Answer Pad */}
                <div className="grid grid-cols-9 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                    const count = numberCounts[num];
                    const isCompleted = count >= 9;
                    const remaining = Math.max(0, 9 - count);
                    const isSelectedNum = grid[selectedCell?.r ?? -1]?.[selectedCell?.c ?? -1] === num;

                    return (
                      <button
                        key={num}
                        onClick={() => updateCellValue(num)}
                        disabled={isGameWon}
                        className={cn(
                          "aspect-square flex flex-col items-center justify-center border rounded-lg transition-all active:scale-95 disabled:opacity-50 relative overflow-hidden",
                          isSelectedNum
                            ? "bg-[#4A4A4A] text-white border-[#4A4A4A]"
                            : isCompleted
                              ? "bg-[#DCE8E0] border-[#B8D1C2] text-[#4A7C59]"
                              : "bg-white border-[#E2DCD5] text-[#6B6B6B] hover:bg-[#E6DED8]"
                        )}
                      >
                        <span className="text-sm font-semibold z-10">{num}</span>
                        {!isCompleted && (
                          <>
                            <div className="absolute top-1 left-0 right-0 flex justify-center gap-0.5 opacity-40">
                              {Array.from({ length: Math.min(remaining, 5) }).map((_, i) => (
                                <div key={i} className="w-1 h-1 rounded-full bg-current" />
                              ))}
                            </div>
                            {remaining > 5 && (
                              <div className="absolute bottom-1 left-0 right-0 flex justify-center gap-0.5 opacity-40">
                                {Array.from({ length: remaining - 5 }).map((_, i) => (
                                  <div key={i} className="w-1 h-1 rounded-full bg-current" />
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
                {/* Notes Pad */}
                <div className="grid grid-cols-9 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <button
                      key={num}
                      onClick={() => updateNoteValue(num)}
                      disabled={isGameWon}
                      className={cn(
                        "aspect-square flex items-center justify-center border rounded-lg text-[10px] font-semibold transition-all active:scale-95 disabled:opacity-50",
                        notes[selectedCell?.r ?? -1]?.[selectedCell?.c ?? -1]?.has(num)
                          ? "bg-[#D9CDC1] text-[#4A4A4A] border-[#D9CDC1]"
                          : "bg-[#F9F6F0] border-[#E2DCD5] text-[#9E9E9E] italic"
                      )}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between items-center">
                <button
                  onClick={handleCheck}
                  disabled={isGameWon}
                  className="flex items-center gap-2 px-6 py-2 bg-white border border-[#E2DCD5] rounded-full text-[#6B6B6B] text-sm font-medium hover:bg-[#E6DED8] hover:text-[#4A4A4A] transition-all active:scale-95 disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  Check
                </button>
                
                <button
                  onClick={() => setIsHomeMenuOpen(true)}
                  className="p-2.5 text-[#6B6B6B] hover:text-[#4A4A4A] hover:bg-[#E2DCD5]/30 rounded-xl border border-[#E2DCD5] bg-white transition-all active:scale-95"
                  title="Home Menu"
                >
                  <Home size={20} />
                </button>
              </div>
            </div>

            {/* Home Menu Modal */}
            <AnimatePresence>
              {isHomeMenuOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsHomeMenuOpen(false)}
                    className="absolute inset-0 bg-[#4A4A4A]/20 backdrop-blur-sm"
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl border border-[#E2DCD5]"
                  >
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold text-[#4A4A4A]">Menu</h2>
                      <button 
                        onClick={() => setIsHomeMenuOpen(false)}
                        className="p-1 hover:bg-[#F9F6F0] rounded-full transition-colors"
                      >
                        <X size={20} className="text-[#6B6B6B]" />
                      </button>
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <button
                        onClick={() => {
                          startNewGame(difficulty);
                          setIsHomeMenuOpen(false);
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-[#F9F6F0] text-[#4A4A4A] font-medium hover:bg-[#E6DED8] transition-colors flex items-center justify-center gap-2"
                      >
                        <RotateCcw size={18} />
                        Restart Game
                      </button>
                      <button
                        onClick={() => {
                          setGameState('title');
                          setIsHomeMenuOpen(false);
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-white border border-[#E2DCD5] text-[#6B6B6B] font-medium hover:bg-[#F9F6F0] transition-colors flex items-center justify-center gap-2"
                      >
                        <Home size={18} />
                        Back to Title
                      </button>
                      <button
                        onClick={() => setIsHomeMenuOpen(false)}
                        className="w-full py-3 px-4 rounded-xl text-[#9E9E9E] font-medium hover:text-[#6B6B6B] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* Footer Info */}
      <footer className="mt-8 text-[#9E9E9E] text-[10px] uppercase tracking-widest font-medium opacity-60">
        Designed by adornAddiciton
      </footer>
    </div>
  );
}
