"use client";

import { useEffect, useRef, useState } from "react";

/** Work out a sum: + - × ÷ ^ %, brackets and √, with the usual precedence. */
export function calculate(input: string): number {
  const tokens = input.replace(/\s/g, "").match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[-+×÷*/^%()√π]|./g) ?? [];
  let i = 0;
  const sum = (): number => {
    let a = product();
    while (tokens[i] === "+" || tokens[i] === "-") a = tokens[i++] === "+" ? a + product() : a - product();
    return a;
  };
  const product = (): number => {
    let a = signed();
    for (;;) {
      const t = tokens[i];
      if (t === "×" || t === "*") {
        i++;
        a *= signed();
      } else if (t === "÷" || t === "/") {
        i++;
        a /= signed();
      } else if (t === "(" || t === "√" || t === "π") a *= signed(); // 2π, 3(4+1)
      else return a;
    }
  };
  const signed = (): number => {
    if (tokens[i] === "-") return i++, -signed();
    if (tokens[i] === "+") return i++, signed();
    return power();
  };
  const power = (): number => {
    let a = atom();
    while (tokens[i] === "%") {
      i++;
      a /= 100;
    }
    return tokens[i] === "^" ? (i++, a ** signed()) : a;
  };
  const atom = (): number => {
    const t = tokens[i++];
    if (t === "√") return Math.sqrt(atom());
    if (t === "π") return Math.PI;
    if (t === "(") {
      const a = sum();
      if (tokens[i] === ")") i++;
      else if (i < tokens.length) throw new Error();
      return a;
    }
    if (t === undefined || !/^[\d.]/.test(t)) throw new Error();
    return Number(t);
  };
  const result = sum();
  if (i < tokens.length || !Number.isFinite(result)) throw new Error();
  return Number(result.toPrecision(12)); // hides 0.1 + 0.2 noise
}

const KEYS = ["C", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "⌫", "=", "√", "^", "π", "%"];
const LABELS: Record<string, string> = { C: "Clear", "⌫": "Delete", "=": "Equals", "÷": "Divide", "×": "Multiply", "-": "Minus", "+": "Plus", "√": "Square root", "^": "To the power of", "π": "Pi", "%": "Percent" };

export function CalculatorApp() {
  const [text, setText] = useState("");
  const [past, setPast] = useState<[string, string][]>([]);
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Not on touch screens, where focus would bring up the keyboard.
    if (window.matchMedia("(hover: hover)").matches) input.current?.focus();
  }, []);

  const type = (value: string) => {
    setText(value.replace(/\*/g, "×").replace(/\//g, "÷"));
    setWrong(false);
  };
  const equals = () => {
    if (!text.trim()) return;
    try {
      const result = String(calculate(text));
      setPast((p) => [...p, [text, result] as [string, string]].slice(-20));
      setText(result);
    } catch {
      setWrong(true);
    }
  };
  const press = (k: string) => {
    if (k === "=") equals();
    else if (k === "C") type("");
    else if (k === "⌫") type(text.slice(0, -1));
    else type(text + k);
  };

  return (
    <form
      className="calc"
      onSubmit={(e) => {
        e.preventDefault();
        equals();
      }}
    >
      <ol aria-label="Earlier sums">
        {[...past].reverse().map(([sum, result], i) => (
          <li key={past.length - i}>
            <button type="button" title="Use this result" onClick={() => type(text + result)}>
              {sum} = <b>{result}</b>
            </button>
          </li>
        ))}
      </ol>
      <input
        ref={input}
        type="text"
        inputMode="none"
        aria-label="Sum"
        aria-invalid={wrong}
        placeholder="0"
        autoComplete="off"
        value={text}
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && type("")}
      />
      <p role="status">{wrong && "That sum can't be worked out"}</p>
      <div>
        {KEYS.map((k) => (
          <button key={k} type="button" aria-label={LABELS[k]} data-kind={k === "=" ? "equals" : /[\d.]/.test(k) ? "digit" : undefined} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </form>
  );
}
