"use client";

import { type Ref, useCallback, useId, useMemo, useState } from "react";

export default function TypingSurface({
  text,
  value,
  disabled,
  inputRef,
  onChange,
  onEscape,
}: {
  text: string;
  value: string;
  disabled?: boolean;
  inputRef: Ref<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onEscape?: () => void;
}) {
  const passageId = useId();
  const [selection, setSelection] = useState(0);
  const cursorPosition = Math.min(selection, value.length);
  const words = useMemo(() => {
    let offset = 0;
    return (
      text.match(/\S+ ?/g)?.map((word) => {
        const start = offset;
        offset += word.length;
        return { word, start };
      }) ?? []
    );
  }, [text]);

  const nextWord = words.findIndex(
    ({ start, word }) => start + word.length > cursorPosition,
  );
  const startWord = Math.max(
    0,
    Math.floor((nextWord < 0 ? words.length - 1 : nextWord) / 16) * 16 - 16,
  );
  const visibleWords = words.slice(startWord, startWord + 52);

  const keepCaretInView = useCallback((cursor: HTMLSpanElement | null) => {
    const area = cursor?.closest<HTMLElement>(".pit-passage");
    if (!area || !cursor) return;
    const lineHeight = cursor.parentElement?.offsetHeight ?? 0;
    const visibleTop = cursor.offsetTop - area.scrollTop;
    if (visibleTop < 0) area.scrollTop = cursor.offsetTop;
    if (visibleTop + lineHeight > area.clientHeight) {
      area.scrollTop = cursor.offsetTop + lineHeight - area.clientHeight;
    }
  }, []);

  return (
    <div className="typing-area pit-input">
      <div className="passage pit-passage" aria-hidden="true">
        {visibleWords.map(({ word, start }) => (
          <span className="word" key={start}>
            {Array.from(word, (char, index) => {
              const position = start + index;
              const caretAtEnd =
                cursorPosition === text.length && position === text.length - 1;
              const active =
                !disabled && (position === cursorPosition || caretAtEnd);
              const state =
                position < value.length
                  ? value[position] === char
                    ? "correct"
                    : "incorrect"
                  : "";
              return (
                <span
                  key={position}
                  className={
                    active
                      ? `${state} caret${caretAtEnd ? " caret-end" : ""}`
                      : state
                  }
                  ref={active ? keepCaretInView : undefined}
                >
                  {char}
                </span>
              );
            })}
          </span>
        ))}
      </div>
      <p className="sr-only" id={passageId}>
        {visibleWords.map(({ word }) => word).join("")}
      </p>
      <textarea
        ref={inputRef}
        aria-label="Type this passage"
        aria-describedby={passageId}
        value={value}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={text.length}
        onPaste={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
        onFocus={(event) => setSelection(event.currentTarget.selectionEnd)}
        onSelect={(event) => setSelection(event.currentTarget.selectionEnd)}
        onChange={(event) => {
          setSelection(event.currentTarget.selectionEnd);
          onChange(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && onEscape) {
            event.preventDefault();
            onEscape();
          }
          if (event.key === "Enter") event.preventDefault();
        }}
      />
    </div>
  );
}
