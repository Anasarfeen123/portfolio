"use client";

import { useEffect, useRef, useState } from "react";

/* The terminal games. Each one listens for keys on its own element, so typing
 * in another window never steers a snake. */

// --- 1. Rock-Solid Responsive Snake Game ---
export function SnakeGame({ onQuit }: { onQuit: () => void }) {
  const width = 22;
  const height = 11;
  const gameRef = useRef<HTMLDivElement>(null);

  const [snake, setSnake] = useState<{ x: number; y: number }[]>([
    { x: 10, y: 5 },
    { x: 9, y: 5 },
    { x: 8, y: 5 },
  ]);
  const [food, setFood] = useState<{ x: number; y: number }>({ x: 16, y: 5 });
  const dirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const spawnFood = (currentSnake: { x: number; y: number }[]) => {
    let newX: number, newY: number;
    do {
      newX = Math.floor(Math.random() * width);
      newY = Math.floor(Math.random() * height);
    } while (currentSnake.some((s) => s.x === newX && s.y === newY));
    return { x: newX, y: newY };
  };

  const changeDir = (dx: number, dy: number) => {
    if (gameOver) return;
    const current = dirRef.current;
    if (dx !== 0 && current.x === -dx) return;
    if (dy !== 0 && current.y === -dy) return;
    dirRef.current = { x: dx, y: dy };
  };

  useEffect(() => {
    const el = gameRef.current;
    el?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === "q") {
        e.preventDefault();
        onQuit();
        return;
      }

      if (gameOver && (code === "Enter" || key === "enter")) {
        e.preventDefault();
        setSnake([{ x: 10, y: 5 }, { x: 9, y: 5 }, { x: 8, y: 5 }]);
        dirRef.current = { x: 1, y: 0 };
        setFood({ x: 16, y: 5 });
        setScore(0);
        setGameOver(false);
        return;
      }

      if (code === "ArrowUp" || code === "KeyW") {
        e.preventDefault();
        changeDir(0, -1);
      } else if (code === "ArrowDown" || code === "KeyS") {
        e.preventDefault();
        changeDir(0, 1);
      } else if (code === "ArrowLeft" || code === "KeyA") {
        e.preventDefault();
        changeDir(-1, 0);
      } else if (code === "ArrowRight" || code === "KeyD") {
        e.preventDefault();
        changeDir(1, 0);
      }
    };

    el?.addEventListener("keydown", handleKeyDown);
    return () => el?.removeEventListener("keydown", handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      const dir = dirRef.current;
      setSnake((prev) => {
        const head = prev[0];
        const newHead = { x: head.x + dir.x, y: head.y + dir.y };

        if (newHead.x < 0 || newHead.x >= width || newHead.y < 0 || newHead.y >= height) {
          setGameOver(true);
          return prev;
        }

        if (prev.some((s) => s.x === newHead.x && s.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 10);
          setFood(spawnFood(newSnake));
        } else {
          newSnake.pop();
        }
        return newSnake;
      });
    }, 90);

    return () => clearInterval(timer);
  }, [food, gameOver]);

  return (
    <div
      ref={gameRef}
      tabIndex={0}
      className="flex flex-col items-center justify-center p-2 font-mono text-xs outline-none select-none"
    >
      <div className="flex items-center justify-between w-full max-w-sm mb-1 text-[var(--accent)] font-bold">
        <span>🐍 SNAKE ARCADE</span>
        <span>SCORE: {score}</span>
      </div>

      <div className="border border-[var(--line)] bg-[var(--background)] p-1 rounded-xl shadow-lg">
        {Array.from({ length: height }).map((_, y) => (
          <div key={y} className="flex">
            {Array.from({ length: width }).map((_, x) => {
              const isHead = snake[0].x === x && snake[0].y === y;
              const isBody = snake.slice(1).some((s) => s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              let char = " ";
              let color = "text-[var(--muted)]/20";

              if (isHead) {
                char = "█";
                color = "text-[var(--accent)] font-bold";
              } else if (isBody) {
                char = "▓";
                color = "text-[var(--accent)]/70";
              } else if (isFood) {
                char = "★";
                color = "text-amber-400 font-bold animate-ping";
              }

              return (
                <span key={x} className={`w-3.5 h-4 text-center leading-none ${color}`}>
                  {char}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* On-Screen Touch / Click Controls */}
      <div className="flex flex-col items-center gap-1 mt-2">
        <button
          onClick={() => changeDir(0, -1)}
          className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
        >
          ▲ UP
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => changeDir(-1, 0)}
            className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
          >
            ◄ LEFT
          </button>
          <button
            onClick={() => changeDir(0, 1)}
            className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
          >
            ▼ DOWN
          </button>
          <button
            onClick={() => changeDir(1, 0)}
            className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
          >
            ► RIGHT
          </button>
        </div>
      </div>

      {gameOver ? (
        <div className="mt-2 text-center text-red-400 font-bold">
          GAME OVER! Press [ENTER] to Restart | [Q] to Quit
        </div>
      ) : (
        <div className="mt-1 text-center text-[10px] text-[var(--muted)]">
          Controls: WASD / Arrow Keys or buttons above | Press [Q] to Quit
        </div>
      )}
    </div>
  );
}

// --- 2. Rock-Solid Responsive Pong Game ---
export function PongGame({ onQuit }: { onQuit: () => void }) {
  const width = 26;
  const height = 11;
  const gameRef = useRef<HTMLDivElement>(null);

  const [paddleY, setPaddleY] = useState(4);
  const [ball, setBall] = useState({ x: 13, y: 5, dx: 1, dy: 1 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const movePaddle = (dir: -1 | 1) => {
    if (gameOver) return;
    setPaddleY((y) => Math.max(0, Math.min(height - 3, y + dir)));
  };

  useEffect(() => {
    const el = gameRef.current;
    el?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === "q") {
        e.preventDefault();
        onQuit();
        return;
      }

      if (gameOver && (code === "Enter" || key === "enter")) {
        e.preventDefault();
        setPaddleY(4);
        setBall({ x: 13, y: 5, dx: 1, dy: 1 });
        setScore(0);
        setGameOver(false);
        return;
      }

      if (code === "ArrowUp" || code === "KeyW") {
        e.preventDefault();
        movePaddle(-1);
      } else if (code === "ArrowDown" || code === "KeyS") {
        e.preventDefault();
        movePaddle(1);
      }
    };

    el?.addEventListener("keydown", handleKeyDown);
    return () => el?.removeEventListener("keydown", handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      setBall((b) => {
        const nextX = b.x + b.dx;
        const nextY = b.y + b.dy;
        let nextDx = b.dx;
        let nextDy = b.dy;

        if (nextY <= 0 || nextY >= height - 1) {
          nextDy = -nextDy;
        }

        if (nextX >= width - 1) {
          nextDx = -nextDx;
        }

        if (nextX === 1) {
          if (nextY >= paddleY && nextY <= paddleY + 2) {
            nextDx = -nextDx;
            setScore((s) => s + 1);
          } else {
            setGameOver(true);
          }
        }

        return { x: nextX, y: nextY, dx: nextDx, dy: nextDy };
      });
    }, 75);

    return () => clearInterval(timer);
  }, [paddleY, gameOver]);

  return (
    <div
      ref={gameRef}
      tabIndex={0}
      className="flex flex-col items-center justify-center p-2 font-mono text-xs outline-none select-none"
    >
      <div className="flex items-center justify-between w-full max-w-sm mb-1 text-[var(--accent)] font-bold">
        <span>🏓 PONG ARCADE</span>
        <span>SCORE: {score}</span>
      </div>

      <div className="border border-[var(--line)] bg-[var(--background)] p-1 rounded-xl shadow-lg">
        {Array.from({ length: height }).map((_, y) => (
          <div key={y} className="flex">
            {Array.from({ length: width }).map((_, x) => {
              const isPaddle = x === 0 && y >= paddleY && y <= paddleY + 2;
              const isBall = ball.x === x && ball.y === y;
              const isWall = x === width - 1;

              let char = " ";
              let color = "text-[var(--muted)]/20";

              if (isPaddle) {
                char = "█";
                color = "text-[var(--accent)] font-bold";
              } else if (isBall) {
                char = "●";
                color = "text-amber-400 font-bold animate-ping";
              } else if (isWall) {
                char = "│";
                color = "text-[var(--muted)]";
              }

              return (
                <span key={x} className={`w-3.5 h-4 text-center leading-none ${color}`}>
                  {char}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* On-Screen Touch / Click Controls */}
      <div className="flex gap-3 mt-2">
        <button
          onClick={() => movePaddle(-1)}
          className="px-4 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
        >
          ▲ MOVE UP
        </button>
        <button
          onClick={() => movePaddle(1)}
          className="px-4 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
        >
          ▼ MOVE DOWN
        </button>
      </div>

      {gameOver ? (
        <div className="mt-2 text-center text-red-400 font-bold">
          GAME OVER! Press [ENTER] to Restart | [Q] to Quit
        </div>
      ) : (
        <div className="mt-1 text-center text-[10px] text-[var(--muted)]">
          Controls: W/S or Up/Down arrows or buttons | Press [Q] to Quit
        </div>
      )}
    </div>
  );
}

// --- 3. Rock-Solid Responsive Space Invaders Game ---
export function InvadersGame({ onQuit }: { onQuit: () => void }) {
  const width = 24;
  const height = 11;
  const gameRef = useRef<HTMLDivElement>(null);

  const [playerX, setPlayerX] = useState(12);
  const [lasers, setLasers] = useState<{ x: number; y: number }[]>([]);
  const [aliens, setAliens] = useState<{ x: number; y: number }[]>([
    { x: 4, y: 1 }, { x: 8, y: 1 }, { x: 12, y: 1 }, { x: 16, y: 1 }, { x: 20, y: 1 },
    { x: 4, y: 2 }, { x: 8, y: 2 }, { x: 12, y: 2 }, { x: 16, y: 2 }, { x: 20, y: 2 },
  ]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const movePlayer = (dir: -1 | 1) => {
    if (gameOver) return;
    setPlayerX((x) => Math.max(0, Math.min(width - 1, x + dir)));
  };

  const shootLaser = () => {
    if (gameOver) return;
    setLasers((prev) => [...prev, { x: playerX, y: height - 2 }]);
  };

  useEffect(() => {
    const el = gameRef.current;
    el?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === "q") {
        e.preventDefault();
        onQuit();
        return;
      }

      if (gameOver && (code === "Enter" || key === "enter")) {
        e.preventDefault();
        setPlayerX(12);
        setLasers([]);
        setAliens([
          { x: 4, y: 1 }, { x: 8, y: 1 }, { x: 12, y: 1 }, { x: 16, y: 1 }, { x: 20, y: 1 },
          { x: 4, y: 2 }, { x: 8, y: 2 }, { x: 12, y: 2 }, { x: 16, y: 2 }, { x: 20, y: 2 },
        ]);
        setScore(0);
        setGameOver(false);
        return;
      }

      if (code === "ArrowLeft" || code === "KeyA") {
        e.preventDefault();
        movePlayer(-1);
      } else if (code === "ArrowRight" || code === "KeyD") {
        e.preventDefault();
        movePlayer(1);
      } else if (code === "Space" || key === " ") {
        e.preventDefault();
        shootLaser();
      }
    };

    el?.addEventListener("keydown", handleKeyDown);
    return () => el?.removeEventListener("keydown", handleKeyDown);
  }, [playerX, gameOver]);

  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      setLasers((prev) => prev.map((l) => ({ ...l, y: l.y - 1 })).filter((l) => l.y >= 0));
    }, 60);

    return () => clearInterval(timer);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver || aliens.length === 0) return;

    setAliens((prevAliens) => {
      let updated = [...prevAliens];
      lasers.forEach((laser) => {
        updated = updated.filter((alien) => {
          if (alien.x === laser.x && alien.y === laser.y) {
            setScore((s) => s + 20);
            return false;
          }
          return true;
        });
      });
      return updated;
    });
  }, [lasers, gameOver]);

  return (
    <div
      ref={gameRef}
      tabIndex={0}
      className="flex flex-col items-center justify-center p-2 font-mono text-xs outline-none select-none"
    >
      <div className="flex items-center justify-between w-full max-w-sm mb-1 text-[var(--accent)] font-bold">
        <span>👾 SPACE INVADERS</span>
        <span>SCORE: {score}</span>
      </div>

      <div className="border border-[var(--line)] bg-[var(--background)] p-1 rounded-xl shadow-lg">
        {Array.from({ length: height }).map((_, y) => (
          <div key={y} className="flex">
            {Array.from({ length: width }).map((_, x) => {
              const isPlayer = y === height - 1 && x === playerX;
              const isLaser = lasers.some((l) => l.x === x && l.y === y);
              const isAlien = aliens.some((a) => a.x === x && a.y === y);

              let char = " ";
              let color = "text-[var(--muted)]/20";

              if (isPlayer) {
                char = "▲";
                color = "text-[var(--accent)] font-bold";
              } else if (isLaser) {
                char = "│";
                color = "text-amber-400 font-bold";
              } else if (isAlien) {
                char = "W";
                color = "text-red-400 font-bold animate-pulse";
              }

              return (
                <span key={x} className={`w-3.5 h-4 text-center leading-none ${color}`}>
                  {char}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* On-Screen Touch / Click Controls */}
      <div className="flex gap-2 mt-2">
        <button
          onClick={() => movePlayer(-1)}
          className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
        >
          ◄ LEFT
        </button>
        <button
          onClick={shootLaser}
          className="px-4 py-1 rounded bg-[var(--accent)] text-black font-extrabold hover:brightness-110 transition-all cursor-pointer shadow-md"
        >
          🚀 SHOOT
        </button>
        <button
          onClick={() => movePlayer(1)}
          className="px-3 py-1 rounded bg-[var(--card-hover)] border border-[var(--line)] text-[var(--heading)] font-bold hover:bg-[var(--accent)] hover:text-black transition-all cursor-pointer"
        >
          ► RIGHT
        </button>
      </div>

      {aliens.length === 0 ? (
        <div className="mt-2 text-center text-emerald-400 font-bold">
          VICTORY! ALL INVADERS DESTROYED! Press [ENTER] to Replay | [Q] to Quit
        </div>
      ) : gameOver ? (
        <div className="mt-2 text-center text-red-400 font-bold">
          GAME OVER! Press [ENTER] to Restart | [Q] to Quit
        </div>
      ) : (
        <div className="mt-1 text-center text-[10px] text-[var(--muted)]">
          Controls: A/D or Arrow keys to Move | SPACE to Shoot | Press [Q] to Quit
        </div>
      )}
    </div>
  );
}

// --- 4. Interactive Number Guessing Game Component ---
export function GuessGame({ onQuit }: { onQuit: () => void }) {
  const [target, setTarget] = useState<number>(() => Math.floor(Math.random() * 100) + 1);
  const [guessInput, setGuessInput] = useState("");
  const [attempts, setAttempts] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>("Guess a number between 1 and 100!");
  const [won, setWon] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(guessInput, 10);
    if (isNaN(val)) return;

    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    if (val < target) {
      setFeedback(`📈 TOO LOW! '${val}' is smaller than the target. Try higher!`);
    } else if (val > target) {
      setFeedback(`📉 TOO HIGH! '${val}' is larger than the target. Try lower!`);
    } else {
      setFeedback(`🎉 BINGO! You guessed ${target} correctly in ${newAttempts} attempt(s)!`);
      setWon(true);
    }
    setGuessInput("");
  };

  const restartGame = () => {
    setTarget(Math.floor(Math.random() * 100) + 1);
    setAttempts(0);
    setFeedback("New target generated! Guess a number between 1 and 100!");
    setWon(false);
    setGuessInput("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 font-mono text-xs select-none">
      <div className="flex items-center justify-between w-full max-w-sm mb-2 text-[var(--accent)] font-bold">
        <span>🎯 NUMBER GUESSING ARCADE</span>
        <span>ATTEMPTS: {attempts}</span>
      </div>

      <div className="w-full max-w-sm border border-[var(--line)] bg-[var(--background)] p-4 rounded-xl shadow-lg space-y-3 text-center">
        <p className="font-semibold text-[var(--heading)] text-sm">{feedback}</p>

        {!won ? (
          <form onSubmit={handleGuess} className="flex gap-2 justify-center mt-2">
            <input
              ref={inputRef}
              type="number"
              min="1"
              max="100"
              value={guessInput}
              onChange={(e) => setGuessInput(e.target.value)}
              placeholder="1-100"
              className="w-24 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--card-bg)] text-[var(--heading)] font-mono font-bold text-center outline-none focus:border-[var(--accent)]"
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[var(--accent)] text-black font-extrabold hover:brightness-110 transition-all cursor-pointer"
            >
              SUBMIT
            </button>
          </form>
        ) : (
          <div className="space-y-2 mt-2">
            <button
              onClick={restartGame}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-black font-extrabold hover:brightness-110 transition-all cursor-pointer w-full"
            >
              PLAY AGAIN 🔄
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-3">
        <button
          onClick={onQuit}
          className="px-3 py-1 rounded border border-[var(--line)] text-[var(--muted)] hover:text-[var(--heading)] transition-all cursor-pointer text-[11px]"
        >
          Quit Game [Q]
        </button>
      </div>
    </div>
  );
}
