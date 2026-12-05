"use client";

import { useState } from "react";

const INITIAL_WORDS = [
  ["clarity", "bliss"],
  ["ponder", "grace"],
  ["keen", "astute", "subtle"],
];

const INITIAL_SET = new Set(INITIAL_WORDS.flat());

type FloatingWord = {
  word: string;
  left: string;
  bottom: string;
  delay: string;
};

const FLOATING_WORDS: FloatingWord[] = [
  { word: "wanderlust", left: "12%", bottom: "26.5rem", delay: "0s" },
  { word: "profound", left: "32%", bottom: "26.5rem", delay: "0.6s" },
  { word: "attentive", left: "52%", bottom: "26.5rem", delay: "1.2s" },
  { word: "vibrant", left: "72%", bottom: "26.5rem", delay: "1.8s" },
  { word: "earnest", left: "20%", bottom: "23.5rem", delay: "2.4s" },
  { word: "sincere", left: "40%", bottom: "23.5rem", delay: "3s" },
  { word: "luminous", left: "58%", bottom: "23.5rem", delay: "3.6s" },
  { word: "resilient", left: "76%", bottom: "23.5rem", delay: "4.2s" },
  { word: "articulate", left: "14%", bottom: "20.75rem", delay: "4.8s" },
  { word: "curious", left: "34%", bottom: "20.75rem", delay: "5.4s" },
  { word: "tranquil", left: "54%", bottom: "20.75rem", delay: "6s" },
  { word: "vivid", left: "72%", bottom: "20.75rem", delay: "6.6s" },
];

function dropOffset(word: string) {
  const sum = [...word].reduce((total, char) => total + char.charCodeAt(0), 0);
  return (sum % 33) - 16;
}

function addToJar(rows: string[][], word: string) {
  const next = rows.map((row) => [...row]);
  if (next[0].length < 4) {
    next[0] = [...next[0], word];
  } else {
    next.unshift([word]);
  }
  return next;
}

export function AuthWordJar() {
  const [floating, setFloating] = useState(FLOATING_WORDS);
  const [dropping, setDropping] = useState<FloatingWord[]>([]);
  const [jarWords, setJarWords] = useState(INITIAL_WORDS);
  const [status, setStatus] = useState("");
  const fillLevel = Math.min(74, 36 + jarWords.length * 2);

  function dropWord(item: FloatingWord) {
    setFloating((words) => words.filter((entry) => entry.word !== item.word));
    setDropping((words) => [...words, item]);
  }

  function finishDrop(item: FloatingWord) {
    setDropping((words) => words.filter((entry) => entry.word !== item.word));
    setJarWords((rows) => addToJar(rows, item.word));
    setStatus(`${item.word} added to your word jar`);
  }

  return (
    <div className="relative flex h-full w-full items-end justify-center">
      {floating.map((item) => (
        <button
          key={item.word}
          type="button"
          onClick={() => dropWord(item)}
          aria-label={`Add "${item.word}" to the word jar`}
          className="animate-[auth-word-float_5s_ease-in-out_infinite] absolute z-10 cursor-pointer rounded-full bg-white/[0.14] px-3 py-1 text-[10.5px] font-semibold text-white/85 shadow-[0_8px_22px_-14px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm transition-colors hover:bg-white/25 hover:text-white"
          style={{
            left: item.left,
            bottom: item.bottom,
            animationDelay: item.delay,
          }}
        >
          {item.word}
        </button>
      ))}

      {dropping.map((item) => (
        <span
          key={item.word}
          aria-hidden
          className="pointer-events-none absolute z-20 -translate-x-1/2"
          style={{
            left: `calc(50% + ${dropOffset(item.word)}px)`,
            bottom: "19.5rem",
          }}
        >
          <span
            onAnimationEnd={() => finishDrop(item)}
            className="block animate-[auth-word-drop_0.95s_cubic-bezier(0.4,0,0.5,1)_forwards] rounded-full bg-white/[0.16] px-3 py-1 text-[10.5px] font-semibold text-white backdrop-blur-sm"
          >
            {item.word}
          </span>
        </span>
      ))}

      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      <div aria-hidden className="relative w-full max-w-[20rem]">
        <div className="mx-auto h-2.5 w-24 rounded-full border border-white/70 bg-white/25" />
        <div className="mx-auto h-3 w-20 rounded-b-md border-x border-b border-white/55 bg-white/[0.07]" />
        <div className="relative h-[18rem] overflow-hidden rounded-[2.5rem] border border-white/60 bg-gradient-to-b from-white/[0.07] via-white/[0.03] to-white/[0.06] shadow-[inset_0_0_60px_rgba(255,255,255,0.08),0_30px_60px_-30px_rgba(0,0,0,0.7)]">
          <div className="absolute inset-y-8 left-5 w-1.5 rounded-full bg-white/20 blur-[1px]" />
          <div className="absolute inset-y-16 right-6 w-1 rounded-full bg-white/[0.12]" />
          <div className="absolute -top-1/3 left-1/2 h-2/3 w-[140%] -translate-x-1/2 rounded-full bg-white/[0.06] blur-2xl" />

          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
            style={{ height: `${fillLevel}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-[#7dd3fc]/15 via-[#a78bfa]/20 to-[#4c1d95]/35" />
            <div className="absolute inset-x-3 top-0 h-2.5 -translate-y-1/2 rounded-[50%] bg-white/25 blur-[1.5px]" />
            <div className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white/[0.08] to-transparent" />
            <div className="absolute left-[22%] top-[38%] size-1.5 rounded-full bg-white/20 blur-[0.5px]" />
            <div className="absolute right-[28%] top-[60%] size-1 rounded-full bg-white/15" />
            <div className="absolute left-[46%] top-[78%] size-1 rounded-full bg-white/10" />
          </div>

          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-[3px] px-3 pb-4">
            {jarWords.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="flex max-w-full justify-center gap-1"
                style={{
                  transform: `translateX(${rowIndex % 2 === 0 ? -6 : 8}px) rotate(${
                    rowIndex % 2 === 0 ? -1.2 : 1.4
                  }deg)`,
                }}
              >
                {row.map((word, wordIndex) => {
                  const isNew = !INITIAL_SET.has(word);
                  return (
                    <span
                      key={`${word}-${wordIndex}`}
                      className="inline-flex shrink-0 animate-[auth-word-drift_6s_ease-in-out_infinite]"
                      style={{
                        animationDelay: `${(rowIndex * 0.6 + wordIndex * 0.3).toFixed(2)}s`,
                        animationDuration: `${5 + ((rowIndex + wordIndex) % 3)}s`,
                      }}
                    >
                      <span
                        className={`group relative inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-300 hover:-translate-y-0.5 ${
                          isNew
                            ? "bg-white/85 text-[#2b1044] shadow-[0_4px_14px_-6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.6)] hover:bg-white"
                            : "bg-white/[0.09] text-white/75 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-white/[0.18] hover:text-white"
                        }`}
                      >
                        {word}
                        <span
                          aria-hidden
                          className="pointer-events-none absolute -top-0.5 left-[28%] size-1 rounded-full bg-white/70 opacity-0 group-hover:animate-[auth-bubble-rise_1.1s_ease-out_infinite] group-hover:opacity-100"
                        />
                        <span
                          aria-hidden
                          className="pointer-events-none absolute -top-1 right-[26%] size-[3px] rounded-full bg-white/60 opacity-0 group-hover:animate-[auth-bubble-rise_1.4s_ease-out_0.3s_infinite] group-hover:opacity-100"
                        />
                      </span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-0 rounded-[2.5rem] bg-gradient-to-tr from-transparent via-transparent to-white/[0.07]" />
        </div>
      </div>
    </div>
  );
}
