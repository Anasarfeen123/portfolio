"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

type Note = { id: number; text: string };
const KEY = "anas-os-notes";

function load(): Note[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // Storage is off or unreadable: start with an empty note.
  }
  return [{ id: 1, text: "" }];
}
const nameOf = (n: Note) => n.text.trim().split("\n")[0].slice(0, 40) || "Untitled";

/** A notepad. Notes are saved as you type, in this browser only. */
export function EditorApp() {
  const [notes, setNotes] = useState(load);
  const [at, setAt] = useState(() => notes[0].id);
  const [saved, setSaved] = useState(true);
  const note = notes.find((n) => n.id === at) ?? notes[0];

  const save = (next: Note[]) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };
  const add = () => {
    const id = Math.max(...notes.map((n) => n.id)) + 1;
    save([{ id, text: "" }, ...notes]);
    setAt(id);
  };
  const remove = () => {
    const rest = notes.filter((n) => n !== note);
    const next = rest.length ? rest : [{ id: note.id + 1, text: "" }];
    save(next);
    setAt(next[0].id);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([note.text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nameOf(note).replace(/[^\p{L}\p{N} _-]/gu, "")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const words = note.text.trim() ? note.text.trim().split(/\s+/).length : 0;

  return (
    <div className="edit">
      <div className="fm__bar">
        <button type="button" aria-label="New note" title="New note" onClick={add}>
          <Plus size={17} />
        </button>
        <span />
        <button type="button" aria-label="Download as a text file" title="Download as a text file" disabled={!note.text} onClick={download}>
          <Download size={16} />
        </button>
        <button type="button" aria-label="Delete note" title="Delete note" disabled={!note.text && notes.length === 1} onClick={remove}>
          <Trash2 size={16} />
        </button>
      </div>
      <nav className="fm__side" aria-label="Notes">
        {notes.map((n) => (
          <button key={n.id} type="button" aria-current={n === note ? "true" : undefined} onClick={() => setAt(n.id)}>
            <span>{nameOf(n)}</span>
          </button>
        ))}
      </nav>
      <textarea
        key={note.id}
        autoFocus
        aria-label="Note"
        placeholder="Write something. It stays in this browser."
        value={note.text}
        onChange={(e) => save(notes.map((n) => (n === note ? { ...n, text: e.target.value } : n)))}
      />
      <p>
        {saved ? "Saved in this browser" : "This browser won't let me save, so download it to keep it"}
        <span>
          {words} word{words === 1 ? "" : "s"}
        </span>
      </p>
    </div>
  );
}
