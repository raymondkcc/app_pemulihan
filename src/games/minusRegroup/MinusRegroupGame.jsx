import { useEffect, useMemo, useRef, useState } from "react";
import { activityHref } from "../../utils/activityNavigation.js";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleHelp,
  Lightbulb,
  Minus,
  Music,
  RotateCcw,
  SkipForward,
  Trash2,
  Undo2,
  Volume2,
  X
} from "lucide-react";

const DEFAULT_PROBLEM = { n1: 603, n2: 536 };
let blockSequence = 0;

function makeBlock(type, row, col, extra = {}) {
  blockSequence += 1;
  return { id: `${Date.now()}-${blockSequence}`, type, row, col, ...extra };
}

function BlockOne({ label }) {
  return <span className="mrg-block mrg-block-one" aria-hidden="true">{label && <span className="mrg-block-one-label">{label}</span>}</span>;
}

function BlockTen() {
  return <span className="mrg-block mrg-block-ten" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</span>;
}

function BlockHundred() {
  return <span className="mrg-block mrg-block-hundred" aria-hidden="true">{Array.from({ length: 100 }, (_, index) => <i key={index} />)}</span>;
}

function BlockVisual({ type, label }) {
  if (type === "H") return <BlockHundred />;
  if (type === "T") return <BlockTen />;
  return <BlockOne label={label} />;
}

function blockName(type) {
  return type === "H" ? "Hundreds" : type === "T" ? "Tens" : "Ones";
}

function getDigits(value) {
  return {
    H: Math.floor(value / 100),
    T: Math.floor(value / 10) % 10,
    O: value % 10
  };
}

function relabelOnesBlocks(entries) {
  const groupKeys = new Set();
  const groupCounts = new Map();

  entries.forEach((entry) => {
    if (entry.type !== "O" || (entry.row !== "build" && entry.row !== "borrow") || entry.col !== "O") return;
    const key = entry.onesMerged ? "merged" : `${entry.row}:${entry.col}`;
    groupKeys.add(key);
  });

  groupKeys.forEach((key) => groupCounts.set(key, 0));

  const mergedBorrowedCount = entries.filter((entry) => (
    entry.type === "O"
    && entry.row !== "trash"
    && entry.col === "O"
    && entry.onesMerged
    && (entry.onesGroup || "borrowed") === "borrowed"
  )).length;
  let mergedBorrowedIndex = 0;
  let mergedOriginalIndex = 0;

  return entries.map((entry) => {
    if (entry.type !== "O" || (entry.row !== "build" && entry.row !== "borrow") || entry.col !== "O") return entry;
    if (entry.onesMerged) {
      const group = entry.onesGroup || "borrowed";
      if (group === "borrowed") {
        mergedBorrowedIndex += 1;
        return { ...entry, value: mergedBorrowedIndex };
      }
      mergedOriginalIndex += 1;
      return { ...entry, value: mergedBorrowedCount + mergedOriginalIndex };
    }
    const key = `${entry.row}:${entry.col}`;
    const nextCount = (groupCounts.get(key) || 0) + 1;
    groupCounts.set(key, nextCount);
    return { ...entry, value: nextCount };
  });
}

function needsRegrouping(n1, n2, level) {
  const first = getDigits(n1);
  const second = getDigits(n2);
  const needsOnes = first.O < second.O;
  const needsTens = first.T - (needsOnes ? 1 : 0) < second.T;
  return needsOnes || (level === "1000" && needsTens);
}

function generateProblem(level, groupingMode, previousTop = null) {
  const maxValue = level === "100" ? 99 : 999;
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const n1 = Math.floor(Math.random() * (maxValue - 20)) + 20;
    const n2 = Math.floor(Math.random() * Math.max(1, n1 - 10)) + 1;
    if (n1 === previousTop || n2 >= n1) continue;

    const regrouping = needsRegrouping(n1, n2, level);
    if (groupingMode === "no-grouping" && regrouping) continue;
    if (groupingMode === "grouping" && !regrouping) continue;
    return { n1, n2 };
  }

  const fallbackProblems = level === "100"
    ? groupingMode === "no-grouping"
      ? [{ n1: 86, n2: 32 }, { n1: 74, n2: 21 }]
      : groupingMode === "grouping"
        ? [{ n1: 73, n2: 28 }, { n1: 61, n2: 27 }]
        : [{ n1: 86, n2: 32 }, { n1: 73, n2: 28 }]
    : groupingMode === "no-grouping"
      ? [{ n1: 845, n2: 312 }, { n1: 754, n2: 321 }]
      : groupingMode === "grouping"
        ? [{ n1: 603, n2: 536 }, { n1: 714, n2: 528 }]
        : [{ n1: 845, n2: 312 }, { n1: 603, n2: 536 }];
  return fallbackProblems.find((candidate) => candidate.n1 !== previousTop) || fallbackProblems[0];
}

function expectedAnswers(problem) {
  let { H: h1, T: t1, O: o1 } = getDigits(problem.n1);
  const { H: h2, T: t2, O: o2 } = getDigits(problem.n2);

  if (o1 < o2) {
    if (t1 === 0) {
      h1 -= 1;
      t1 += 10;
    }
    t1 -= 1;
    o1 += 10;
  }
  const answerO = o1 - o2;

  if (t1 < t2) {
    t1 += 10;
    h1 -= 1;
  }
  const answerT = t1 - t2;
  const answerH = h1 - h2;

  return {
    a_H: answerH > 0 ? String(answerH) : "",
    a_T: answerH > 0 || answerT > 0 ? String(answerT) : "",
    a_O: String(answerO)
  };
}

function displayAnswerValue(expected, key) {
  return expected[key] || "";
}

function tone(context, frequency, duration, type = "sine", volume = 0.14) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

function BlockCard({ type, onClick, onDragStart, label }) {
  return (
    <button
      className={`mrg-bank-card mrg-bank-card-${type.toLowerCase()}`}
      type="button"
      draggable="true"
      onDragStart={(event) => onDragStart(event, type, "bank")}
      onClick={onClick}
      aria-label={`Add ${label}`}
    >
      <span className="mrg-bank-visual"><BlockVisual type={type} /></span>
      <strong>{label}</strong>
    </button>
  );
}

function MathPanel({ phase, level, topBoxes, pendingBorrowCols, crossedDigits, crossedValues, displayH1, displayT1, displayO1, displayH2, displayT2, displayO2, inputs, focusedCell, onFocus, onSubmit, onKeypadPress, onApplyBorrow, onReverse, canReverse }) {
  const answerCells = [
    { id: "a_H", value: inputs.a_H, label: "Hundreds answer", tone: "hundreds", disabled: level === "100" },
    { id: "a_T", value: inputs.a_T, label: "Tens answer", tone: "tens", disabled: false },
    { id: "a_O", value: inputs.a_O, label: "Ones answer", tone: "ones", disabled: false }
  ];

  function renderTopBox(col, toneName) {
    const isPending = pendingBorrowCols[col];
    if (isPending) {
      return (
        <button
          className={`mrg-top-box mrg-tone-${toneName} is-borrow-action`}
          type="button"
          onClick={() => onApplyBorrow(col)}
          title="Add 10 to this place"
          aria-label={`Add 10 to ${blockName(col)}`}
        >
          10
        </button>
      );
    }
    return <span className={`mrg-top-box mrg-tone-${toneName}`}>{topBoxes[col]}</span>;
  }

  function renderDigit(value, col, className) {
    return (
      <strong className={`mrg-math-digit ${className} ${crossedDigits[col] ? "is-crossed" : ""}`}>
        {crossedDigits[col]
          ? <span className="mrg-crossed-digit">{crossedValues[col]}</span>
          : value}
      </strong>
    );
  }

  return (
    <aside className={`mrg-math-panel ${phase === "build" ? "is-locked" : ""}`}>
      <div className="mrg-panel-title">Math Panel</div>
      <div className="mrg-panel-scroll">
        <div className="mrg-equation-card">
          <div className="mrg-panel-equation-grid" aria-label="Place value equation">
            <span />
            {renderTopBox("H", "h")}
            {renderTopBox("T", "t")}
            {renderTopBox("O", "o")}

            <span />
            {renderDigit(displayH1, "H", "mrg-tone-h-text")}
            {renderDigit(displayT1, "T", "mrg-tone-t-text")}
            {renderDigit(displayO1, "O", "mrg-tone-o-text")}

            <span className="mrg-minus-symbol"><Minus size={25} strokeWidth={4} /></span>
            <strong className="mrg-math-digit mrg-tone-h-text">{displayH2}</strong>
            <strong className="mrg-math-digit mrg-tone-t-text">{displayT2}</strong>
            <strong className="mrg-math-digit mrg-tone-o-text">{displayO2}</strong>

            <span className="mrg-answer-line" />
            <span className="mrg-answer-line" />
            <span className="mrg-answer-line" />
            <span className="mrg-answer-line" />

            <span />
            {answerCells.map((cell) => (
              <button
                className={`mrg-answer-cell mrg-tone-${cell.tone} ${focusedCell === cell.id ? "is-focused" : ""}`}
                type="button"
                key={cell.id}
                disabled={phase !== "solve" || cell.disabled}
                onClick={() => onFocus(cell.id)}
                aria-label={cell.label}
              >
                {cell.value}
              </button>
            ))}
          </div>

          <button className="mrg-submit-button" type="button" onClick={onSubmit} disabled={phase !== "solve"}>
            Submit <Check size={19} strokeWidth={3} />
          </button>
          <button className="mrg-reverse-button" type="button" onClick={onReverse} disabled={!canReverse}>
            <RotateCcw size={17} /> Reverse borrowing
          </button>
        </div>

        {focusedCell && phase === "solve" && (
          <div className="mrg-keypad" role="dialog" aria-label="Select number">
            <div className="mrg-keypad-heading">
              <span>Select Number</span>
              <button type="button" onClick={() => onFocus(null)} aria-label="Close number picker"><X size={18} /></button>
            </div>
            <div className="mrg-keypad-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
                <button type="button" key={number} onClick={() => onKeypadPress(String(number))}>{number}</button>
              ))}
              <button className="is-delete" type="button" onClick={() => onKeypadPress("DEL")}>DEL</button>
              <button type="button" onClick={() => onKeypadPress("0")}>0</button>
              <span aria-hidden="true" />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function MinusRegroupGame({ onComplete, backHref = "/murid/ruang", teachingMode = false, teacherReturnTo }) {
  const [level, setLevel] = useState("1000");
  const [groupingMode, setGroupingMode] = useState("mixed");
  const [problem, setProblem] = useState(DEFAULT_PROBLEM);
  const [phase, setPhase] = useState("build");
  const [blocks, setBlocks] = useState([]);
  const [regroupValues, setRegroupValues] = useState({ H: 0, T: 0 });
  const [pendingBorrow, setPendingBorrow] = useState({ T: 0, O: 0 });
  const [borrowHistory, setBorrowHistory] = useState([]);
  const [history, setHistory] = useState([]);
  const [showBuildClue, setShowBuildClue] = useState(false);
  const [showSolveClue, setShowSolveClue] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackKind, setFeedbackKind] = useState("error");
  const [inputs, setInputs] = useState({ a_H: "", a_T: "", a_O: "" });
  const [focusedCell, setFocusedCell] = useState(null);
  const [musicMode, setMusicMode] = useState("off");
  const [boardMotion, setBoardMotion] = useState("");
  const audioContextRef = useRef(null);
  const errorTimerRef = useRef(null);
  const motionTimerRef = useRef(null);
  const completionNotifiedRef = useRef(false);

  const expected = useMemo(() => expectedAnswers(problem), [problem]);

  useEffect(() => () => {
    window.clearTimeout(errorTimerRef.current);
    window.clearTimeout(motionTimerRef.current);
  }, []);

  useEffect(() => {
    if (phase !== "success" || completionNotifiedRef.current) return;
    completionNotifiedRef.current = true;
    onComplete?.();
  }, [onComplete, phase]);

  useEffect(() => {
    if (musicMode === "off") return undefined;
    const context = getAudioContext();
    if (!context) return undefined;
    const notes = musicMode === "peaceful" ? [392, 440, 523.25, 587.33, 659.25] : [261.63, 329.63, 392, 523.25];
    let noteIndex = 0;
    const intervalId = window.setInterval(() => {
      tone(context, notes[noteIndex % notes.length], musicMode === "peaceful" ? 1.8 : .24, musicMode === "peaceful" ? "sine" : "square", musicMode === "peaceful" ? .05 : .04);
      noteIndex += 1;
    }, musicMode === "peaceful" ? 650 : 260);
    return () => window.clearInterval(intervalId);
  }, [musicMode]);

  function getAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContextRef.current) audioContextRef.current = new AudioContextClass();
    if (audioContextRef.current.state === "suspended") audioContextRef.current.resume();
    return audioContextRef.current;
  }

  function playSound(type) {
    const context = getAudioContext();
    if (!context) return;
    if (type === "drop") tone(context, 400, .1, "sine", .12);
    if (type === "trash") tone(context, 150, .2, "triangle", .12);
    if (type === "shatter") {
      tone(context, 200, .1, "square", .1);
      window.setTimeout(() => tone(context, 800, .1, "square", .08), 55);
    }
    if (type === "error") tone(context, 110, .2, "sawtooth", .1);
    if (type === "success") [440, 554.37, 659.25, 880].forEach((frequency, index) => window.setTimeout(() => tone(context, frequency, .35, "triangle", .12), index * 120));
  }

  function toggleMusic() {
    getAudioContext();
    setMusicMode((current) => current === "off" ? "peaceful" : current === "peaceful" ? "exciting" : "off");
  }

  function triggerBoardMotion(type) {
    setBoardMotion(type);
    window.clearTimeout(motionTimerRef.current);
    motionTimerRef.current = window.setTimeout(() => setBoardMotion(""), 900);
  }

  function startProblem(nextLevel = level, nextGroupingMode = groupingMode) {
    window.clearTimeout(motionTimerRef.current);
    setProblem(generateProblem(nextLevel, nextGroupingMode, problem.n1));
    setPhase("build");
    setBlocks([]);
    setRegroupValues({ H: 0, T: 0 });
    setPendingBorrow({ T: 0, O: 0 });
    setBorrowHistory([]);
    setHistory([]);
    setInputs({ a_H: "", a_T: "", a_O: "" });
    setFocusedCell(null);
    setBoardMotion("");
    setShowBuildClue(false);
    setShowSolveClue(false);
    setShowReminder(false);
    setErrorMsg("");
    completionNotifiedRef.current = false;
  }

  function saveState(kind = "edit") {
    setHistory((current) => [...current, { kind, blocks: [...blocks], regroupValues: { ...regroupValues }, pendingBorrow: { ...pendingBorrow } }]);
  }

  function handleUndo() {
    const lastState = history[history.length - 1];
    if (!lastState) return;
    setBlocks(lastState.blocks);
    setRegroupValues(lastState.regroupValues || { H: 0, T: 0 });
    setPendingBorrow(lastState.pendingBorrow || { T: 0, O: 0 });
    setHistory((current) => current.slice(0, -1));
    if (lastState.kind === "borrow") setBorrowHistory((current) => current.slice(0, -1));
  }

  function handleReverse() {
    const lastBorrow = borrowHistory[borrowHistory.length - 1];
    if (!lastBorrow) return;
    setBlocks(lastBorrow.blocks);
    setRegroupValues(lastBorrow.regroupValues);
    setPendingBorrow(lastBorrow.pendingBorrow);
    setBorrowHistory((current) => current.slice(0, -1));
    setHistory([]);
    setInputs({ a_H: "", a_T: "", a_O: "" });
    setFocusedCell(null);
    playSound("drop");
  }

  function triggerError(message = "Solve right to left. Ones first.") {
    setFeedbackKind("error");
    setErrorMsg(message);
    setFocusedCell(null);
    playSound("error");
    window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => setErrorMsg(""), 2500);
  }

  function triggerBorrowHint(message) {
    setFeedbackKind("hint");
    setErrorMsg(message);
    setFocusedCell(null);
    playSound("drop");
    window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => setErrorMsg(""), 3400);
  }

  function getBorrowCheck(targetCol) {
    const first = getDigits(problem.n1);
    const second = getDigits(problem.n2);
    if (targetCol === "T") {
      const available = first.T + (regroupValues.H > 0 ? 10 : 0) - regroupValues.T;
      return { available, needed: second.T, unit: "tens", unitLabel: "tens" };
    }
    const available = first.O + (regroupValues.T * 10);
    return { available, needed: second.O, unit: "ones", unitLabel: "ones" };
  }

  function explainUnneededBorrow(targetCol) {
    const check = getBorrowCheck(targetCol);
    if (check.available >= check.needed) {
      triggerBorrowHint(`Nice check! ${check.available} ${check.unitLabel} ${check.available === 1 ? "is" : "are"} enough to take away ${check.needed}. Keep this column as it is; no borrowing needed.`);
      return true;
    }
    return false;
  }

  function handleDragStart(event, blockOrType, source) {
    event.dataTransfer.setData("text/plain", JSON.stringify({ item: blockOrType, source }));
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDrop(event, targetRow, targetCol) {
    event.preventDefault();
    const dataString = event.dataTransfer.getData("text/plain");
    if (!dataString) return;

    let data;
    try {
      data = JSON.parse(dataString);
    } catch {
      return;
    }

    const { item, source } = data;
    if (phase === "build" && targetRow !== "build") return;
    if (phase === "solve" && targetRow === "build") return;

    if (source === "bank") {
      if (phase !== "build" || targetRow !== "build") return;
      if (item !== targetCol) {
        triggerError("Put Hundreds, Tens and Ones in their own places.");
        return;
      }
      addBankBlock(item, targetCol);
      return;
    }

    const block = item;
    if (!block || block.row === targetRow && block.col === targetCol) return;

    if (phase === "build") {
      if (block.type !== targetCol) {
        triggerError("Put Hundreds, Tens and Ones in their own places.");
        return;
      }
      saveState();
      setBlocks((current) => relabelOnesBlocks(current.map((entry) => entry.id === block.id ? { ...entry, row: targetRow, col: targetCol } : entry)));
      playSound("drop");
      return;
    }

    if (targetRow === "trash") {
      if (isTrashingOutOfOrder(block.type)) {
        triggerError();
        return;
      }
      saveState();
      setBlocks((current) => relabelOnesBlocks(current.map((entry) => entry.id === block.id
        ? { ...entry, row: "trash", col: "all", previousRow: entry.row, previousCol: entry.col }
        : entry)));
      playSound("trash");
      return;
    }

    if (targetRow === "borrow") {
      if (block.type === "H" && targetCol === "T") {
        shatterBlock(block, "H", "T", "T");
        return;
      }
      if (block.type === "T" && targetCol === "O") {
        shatterBlock(block, "T", "O", "O");
        return;
      }
      if (block.type === "H" && targetCol === "O") {
        triggerError("Hundreds cannot go in the Ones place. Shatter a Hundred into Tens first.");
        return;
      }
      triggerError("Shatter a Hundred into Tens, or a Ten into Ones.");
    }
  }

  function shatterBlock(block, sourceType, sourceCol, outputType) {
    if (pendingBorrow[sourceCol]) {
      triggerError("Tap the 10 above the number before borrowing again.");
      return;
    }
    if (explainUnneededBorrow(sourceCol)) return;
    if (sourceCol === "T" && regroupValues.H > 0) return;
    if (sourceCol === "O" && regroupValues.T > 0) return;
    setBorrowHistory((current) => [...current, { blocks: [...blocks], regroupValues: { ...regroupValues }, pendingBorrow: { ...pendingBorrow } }]);
    saveState("borrow");
    // The source place changes as soon as its block is shattered. The new
    // ten-unit group stays pending until the teacher taps the 10 above it.
    setRegroupValues((current) => ({ ...current, [sourceType]: current[sourceType] + 1 }));
    setBlocks((current) => {
      const rest = current.filter((entry) => entry.id !== block.id);
      // Keep the original place-value blocks in Build Space. Borrow Space only
      // contains the ten newly exchanged blocks, so the two groups stay clear.
      const newBlocks = Array.from({ length: 10 }, (_, index) => makeBlock(outputType, "borrow", sourceCol, outputType === "O"
        ? { value: index + 1, onesGroup: "borrowed", motion: "shatter" }
        : { motion: "shatter" }));
      return relabelOnesBlocks([...rest, ...newBlocks]);
    });
    setPendingBorrow((current) => ({
      ...current,
      // Dragging a newly exchanged ten directly into Ones completes the
      // pending tens exchange before opening the ones exchange.
      ...(sourceCol === "O" ? { T: 0, O: 1 } : { [sourceCol]: 1 })
    }));
    triggerBoardMotion("shatter");
    playSound("shatter");
  }

  function applyBorrow(targetCol) {
    if (phase !== "solve" || !pendingBorrow[targetCol]) return;
    saveState("apply-borrow");
    setPendingBorrow((current) => ({ ...current, [targetCol]: 0 }));
    if (targetCol === "O") {
      setBlocks((current) => relabelOnesBlocks(current.map((entry) => {
        if (entry.type !== "O" || entry.col !== "O") return entry;
        if (entry.row === "borrow") return { ...entry, onesMerged: true, onesGroup: "borrowed", motion: "merge" };
        if (entry.row === "build") return { ...entry, row: "borrow", col: "O", onesMerged: true, onesGroup: "original", motion: "merge" };
        return entry;
      })));
    }
    triggerBoardMotion("merge");
    playSound("drop");
  }

  function handleBorrowClick(targetCol) {
    if (phase !== "solve") return;
    if (pendingBorrow.T || pendingBorrow.O) {
      triggerError("Tap the 10 above the number first.");
      return;
    }

    if (explainUnneededBorrow(targetCol)) return;

    if (targetCol === "T") {
      if (regroupValues.H > 0) return;
      const hundredBlock = blocks.find((block) => block.type === "H" && block.row !== "trash");
      if (!hundredBlock) return;
      shatterBlock(hundredBlock, "H", "T", "T");
      return;
    }

    const tenBlock = blocks.find((block) => block.type === "T" && block.row === "borrow")
      || blocks.find((block) => block.type === "T" && block.row === "build");
    if (tenBlock && regroupValues.T === 0) {
      shatterBlock(tenBlock, "T", "O", "O");
      return;
    }

    if (blocks.some((block) => block.type === "H" && block.row !== "trash")) {
      triggerError("Tens is 0. Shatter a Hundred into Tens first.");
    }
  }

  function addBankBlock(type, targetCol = type) {
    if (phase !== "build") return;
    if (type !== targetCol) return;
    if (blocks.filter((block) => block.row === "build" && block.col === targetCol).length >= 9) return;
    saveState();
    const nextValue = type === "O" ? blocks.filter((block) => block.type === "O" && block.row === "build").length + 1 : undefined;
    setBlocks((current) => relabelOnesBlocks([...current, makeBlock(type, "build", targetCol, nextValue
      ? { value: nextValue, onesGroup: "original" }
      : {})]));
    playSound("drop");
  }

  function handleBankClick(type) {
    addBankBlock(type, type);
  }

  function handleBlockClick(block) {
    if (phase === "build" && block.row === "build") {
      saveState();
      setBlocks((current) => relabelOnesBlocks(current.filter((entry) => entry.id !== block.id)));
      playSound("trash");
      return;
    }

    if (phase !== "solve") return;
    if (block.row === "build" || block.row === "borrow") {
      if (isTrashingOutOfOrder(block.type)) {
        triggerError();
        return;
      }
      saveState();
      setBlocks((current) => relabelOnesBlocks(current.map((entry) => entry.id === block.id
        ? { ...entry, row: "trash", col: "all", previousRow: entry.row, previousCol: entry.col }
        : entry)));
      playSound("trash");
    } else if (block.row === "trash") {
      saveState();
      setBlocks((current) => relabelOnesBlocks(current.map((entry) => {
        if (entry.id !== block.id) return entry;
        const { previousRow, previousCol, ...rest } = entry;
        return { ...rest, row: previousRow || "build", col: previousCol || entry.type };
      })));
      playSound("drop");
    }
  }

  function isTrashingOutOfOrder(blockType) {
    if (blockType === "T" && inputs.a_O !== expected.a_O) return true;
    if (blockType === "H") {
      if (inputs.a_O !== expected.a_O) return true;
      const tensOkay = inputs.a_T === expected.a_T || expected.a_T === "" && inputs.a_T === "0";
      if (!tensOkay) return true;
    }
    return false;
  }

  function handleCellFocus(cellId) {
    if (!cellId) {
      setFocusedCell(null);
      return;
    }
    if (pendingBorrow.T || pendingBorrow.O) {
      triggerError("Tap the 10 above the number before solving.");
      return;
    }
    if (cellId === "a_T" && inputs.a_O !== expected.a_O) {
      triggerError();
      return;
    }
    if (cellId === "a_H" && inputs.a_T !== expected.a_T) {
      if (expected.a_T === "" && inputs.a_T === "0") triggerError("No need to write 0 at the front. Leave it blank.");
      else triggerError();
      return;
    }
    setFocusedCell(cellId);
  }

  function handleKeypadPress(value) {
    getAudioContext();
    if (!focusedCell) return;
    if (value === "DEL") setInputs((current) => ({ ...current, [focusedCell]: "" }));
    else {
      setInputs((current) => ({ ...current, [focusedCell]: value }));
      setFocusedCell(null);
    }
  }

  function handleSubmit() {
    setFocusedCell(null);
    if (inputs.a_O === expected.a_O && inputs.a_T === expected.a_T && inputs.a_H === expected.a_H) {
      triggerBoardMotion("success");
      playSound("success");
      setPhase("success");
      return;
    }

    const expectedTotal = Number(expected.a_H || 0) * 100 + Number(expected.a_T || 0) * 10 + Number(expected.a_O || 0);
    const userTotal = Number(inputs.a_H || 0) * 100 + Number(inputs.a_T || 0) * 10 + Number(inputs.a_O || 0);
    if (userTotal === expectedTotal) triggerError("Almost. Do not write zeros at the front.");
    else triggerError("Incorrect answer. Check your math.");
  }

  useEffect(() => {
    if (phase !== "build") return undefined;
    const counts = { H: 0, T: 0, O: 0 };
    blocks.forEach((block) => {
      if (block.row === "build" && block.col === block.type) counts[block.type] += 1;
    });
    const total = counts.H * 100 + counts.T * 10 + counts.O;
    if (total !== problem.n1) return undefined;
    const timer = window.setTimeout(() => {
      setPhase("solve");
      setShowReminder(true);
      setHistory([]);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [blocks, phase, problem.n1]);

  const counts = { H: 0, T: 0, O: 0 };
  blocks.forEach((block) => {
    if (block.row === "build" && block.col === block.type) counts[block.type] += 1;
  });

  const firstDigits = getDigits(problem.n1);
  const secondDigits = getDigits(problem.n2);
  const workingDigits = {
    H: firstDigits.H - regroupValues.H,
    T: firstDigits.T + (pendingBorrow.T ? 0 : 10 * regroupValues.H) - regroupValues.T,
    O: firstDigits.O + (pendingBorrow.O ? 0 : 10 * regroupValues.T)
  };
  const displayH1 = phase === "build" ? counts.H || "" : workingDigits.H || "";
  const displayT1 = phase === "build" ? counts.T || (counts.H > 0 ? "0" : "") : workingDigits.T;
  // Keep the original ones digit in the equation row. The merged value is
  // shown in the top place-value box after the teacher applies the borrow.
  const displayO1 = phase === "build" ? counts.O : firstDigits.O;
  const displayH2 = phase === "build" ? "" : secondDigits.H || "";
  const displayT2 = phase === "build" ? "" : secondDigits.T;
  const displayO2 = phase === "build" ? "" : secondDigits.O;
  const topBoxes = { H: "", T: "", O: "" };
  if (regroupValues.H > 0) {
    topBoxes.H = firstDigits.H - regroupValues.H;
  }
  if (regroupValues.H > 0 || regroupValues.T > 0) {
    topBoxes.T = firstDigits.T + 10 * regroupValues.H - regroupValues.T;
  }
  if (regroupValues.T > 0) {
    topBoxes.O = firstDigits.O + 10 * regroupValues.T;
  }
  const pendingBorrowCols = { H: false, T: pendingBorrow.T > 0, O: pendingBorrow.O > 0 };
  const crossedDigits = { H: regroupValues.H > 0, T: regroupValues.T > 0, O: regroupValues.T > 0 && !pendingBorrow.O };
  const crossedValues = {
    H: firstDigits.H,
    T: firstDigits.T + 10 * regroupValues.H,
    O: firstDigits.O
  };
  const stepIndex = phase === "build" ? 0 : phase === "success" ? 3 : pendingBorrow.T || pendingBorrow.O ? 1 : 2;
  const stepLabel = phase === "build"
    ? "Build the number"
    : phase === "success"
      ? "Complete"
      : pendingBorrow.T || pendingBorrow.O
        ? "Regroup"
        : "Solve from ones";

  function renderBlock(block) {
    return (
      <button
        className={`mrg-mat-block ${block.motion ? `is-${block.motion}` : ""}`}
        type="button"
        key={block.id}
        draggable="true"
        onDragStart={(event) => handleDragStart(event, block, "mat")}
        onClick={(event) => { event.stopPropagation(); handleBlockClick(block); }}
        title={block.row === "trash" ? "Click to undo" : `Click to move ${blockName(block.type)}`}
        aria-label={`${blockName(block.type)} block${block.value ? ` ${block.value}` : ""}`}
      >
        <BlockVisual type={block.type} label={block.value} />
      </button>
    );
  }

  function renderMatZone(row, col, title, toneName) {
    const zoneBlocks = blocks
      .filter((block) => block.row === row && (row === "trash" || block.col === col))
      .sort((left, right) => row === "borrow" && col === "O" ? (left.value || 0) - (right.value || 0) : 0);
    const isBuildTarget = phase === "build" && row === "build";
    const isTrashTarget = phase === "solve" && row === "trash";
    const hasHundred = blocks.some((block) => block.type === "H" && block.row !== "trash");
    const hasTen = blocks.some((block) => block.type === "T" && (block.row === "borrow" || block.row === "build"));
    const canBorrowHundred = hasHundred && regroupValues.H === 0 && !pendingBorrow.T;
    const canBorrowTen = hasTen && regroupValues.T === 0 && !pendingBorrow.O;
    const isShatterTarget = phase === "solve" && row === "borrow" && (
      col === "T" && canBorrowHundred
      || col === "O" && canBorrowTen
    );
    const isBorrowCheckZone = phase === "solve" && row === "borrow" && (col === "T" || col === "O");
    const isClickableBorrow = isBorrowCheckZone;
    return (
      <div
        className={`mrg-zone mrg-zone-${row} mrg-zone-${toneName} ${isBuildTarget || isTrashTarget || isShatterTarget ? "is-target" : ""} ${isBorrowCheckZone ? "is-borrow-check" : ""}`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => handleDrop(event, row, col)}
        onClick={() => { if (isBorrowCheckZone) handleBorrowClick(col); }}
        onKeyDown={(event) => {
          if (!isClickableBorrow || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          if (isBorrowCheckZone) handleBorrowClick(col);
        }}
        role={isClickableBorrow ? "button" : undefined}
        tabIndex={isClickableBorrow ? 0 : -1}
        aria-label={isBorrowCheckZone ? `${title}. Check whether borrowing is needed` : undefined}
      >
        <span className="mrg-zone-label">{row === "trash" ? <><Trash2 size={13} /> {title}</> : title}</span>
        <div className="mrg-zone-blocks">{zoneBlocks.map(renderBlock)}</div>
      </div>
    );
  }

  return (
    <main className="mrg-app">
      <header className="mrg-topbar">
        <a className="mrg-home-link" href={backHref} aria-label="Kembali"><ArrowLeft size={17} /> <span>Kembali</span></a>
        <div className="mrg-equation-pill" aria-label={`${problem.n1} minus ${problem.n2}`}>
          <strong>{problem.n1} - {problem.n2} = </strong><span>{phase === "success" ? problem.n1 - problem.n2 : "?"}</span><button className="mrg-equation-skip-button" type="button" onClick={() => startProblem()} title="Skip question" aria-label="Skip question"><SkipForward size={17} strokeWidth={3} /></button>
        </div>
        <div className="mrg-controls">
          <label><span className="sr-only">Number range</span><select value={level} onChange={(event) => { setLevel(event.target.value); startProblem(event.target.value, groupingMode); }}><option value="100">Under 100</option><option value="1000">Under 1000</option></select></label>
          <label><span className="sr-only">Regrouping mode</span><select value={groupingMode} onChange={(event) => { setGroupingMode(event.target.value); startProblem(level, event.target.value); }}><option value="no-grouping">No Regroup</option><option value="mixed">Mixed</option><option value="grouping">Force Regroup</option></select></label>
          <button className="mrg-music-button" type="button" onClick={toggleMusic} title="Toggle background music"><Music size={16} /><span>{musicMode === "peaceful" ? "Peaceful" : musicMode === "exciting" ? "Exciting" : "Off"}</span></button>
        </div>
      </header>

      <div className="mrg-game-body">
        <aside className="mrg-bank">
          <div className="mrg-bank-title">Bank</div>
          <div className="mrg-bank-content">
            <div className="mrg-bank-heading"><span>Seret / Klik</span><button type="button" onClick={() => setShowBuildClue(true)} aria-label="Buka bantuan" title="Bantuan"><CircleHelp size={16} /></button></div>
            {level === "1000" && <BlockCard type="H" label="Hundreds" onClick={() => handleBankClick("H")} onDragStart={handleDragStart} />}
            <BlockCard type="T" label="Tens" onClick={() => handleBankClick("T")} onDragStart={handleDragStart} />
            <BlockCard type="O" label="Ones" onClick={() => handleBankClick("O")} onDragStart={handleDragStart} />
            <button className="mrg-undo-button" type="button" onClick={handleUndo} disabled={history.length === 0}><Undo2 size={18} /> Undo</button>
          </div>
        </aside>

        <section className={`mrg-mat-board ${boardMotion ? `is-${boardMotion}` : ""}`} aria-label="Place value work area">
          <div className="mrg-place-headings"><span>Hundreds</span><span>Tens</span><span>Ones</span></div>
          <div className="mrg-step-rail" aria-label={`${stepLabel}, step ${stepIndex + 1} of 4`}>
            <span className="mrg-step-count">{phase === "success" ? "Ready!" : `Step ${stepIndex + 1} of 4`}</span>
            <div className="mrg-step-track" aria-hidden="true">{[0, 1, 2, 3].map((step) => <span className={step <= stepIndex ? "is-active" : ""} key={step} />)}</div>
            <strong>{stepLabel}</strong>
          </div>
          <div className="mrg-zone-row mrg-borrow-row">
            {renderMatZone("borrow", "H", "Borrow Space", "h")}
            {renderMatZone("borrow", "T", "Shatter Hundreds here", "t")}
            {renderMatZone("borrow", "O", "Shatter Tens here", "o")}
          </div>
          <div className={`mrg-zone-row mrg-build-row ${phase === "solve" ? "is-solving" : ""}`}>
            {renderMatZone("build", "H", "Build Space", "h")}
            {renderMatZone("build", "T", "Build Space", "t")}
            {renderMatZone("build", "O", "Build Space", "o")}
          </div>
          <div className={`mrg-trash-zone ${phase === "build" ? "is-disabled" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(event, "trash", "all")}>
            <span className="mrg-trash-title"><Trash2 size={15} /> Trash Area</span>
            <div className="mrg-trash-blocks">{blocks.filter((block) => block.row === "trash").map(renderBlock)}</div>
          </div>
          {phase === "success" && <div className="mrg-success-sparks" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>}
        </section>

        <MathPanel
          phase={phase}
          level={level}
          topBoxes={topBoxes}
          pendingBorrowCols={pendingBorrowCols}
          crossedDigits={crossedDigits}
          crossedValues={crossedValues}
          displayH1={displayH1}
          displayT1={displayT1}
          displayO1={displayO1}
          displayH2={displayH2}
          displayT2={displayT2}
          displayO2={displayO2}
          inputs={inputs}
          focusedCell={focusedCell}
          onFocus={handleCellFocus}
          onSubmit={handleSubmit}
          onKeypadPress={handleKeypadPress}
          onApplyBorrow={applyBorrow}
          onReverse={handleReverse}
          canReverse={borrowHistory.length > 0}
        />
      </div>

      <footer className="mrg-footer"><span><Volume2 size={15} /> Bina nombor atas dahulu, kemudian tolak dari unit ke puluh dan ratus.</span><a className="mrg-footer-game" href={activityHref("/mosquito-splat?op=tolak&game=mosquito", { teacherMode: teachingMode, returnTo: teacherReturnTo })}>Permainan Nyamuk</a><a href={teachingMode ? backHref : "/murid/matematik/aktiviti"} aria-label="Kembali ke pilihan matematik"><ArrowRight size={15} /> Matematik</a></footer>

      {errorMsg && (
        <div className={`mrg-error-toast ${feedbackKind === "hint" ? "is-gentle" : ""}`} role="alert">
          <span className="mrg-feedback-icon">{feedbackKind === "hint" ? <Lightbulb size={22} /> : <X size={22} />}</span>
          <span className="mrg-feedback-copy">
            <strong>{feedbackKind === "hint" ? "Place-value check" : "Try again"}</strong>
            <span>{errorMsg}</span>
          </span>
          {feedbackKind === "hint" && <span className="mrg-feedback-spark" aria-hidden="true">+</span>}
        </div>
      )}

      {(showBuildClue || showSolveClue || showReminder) && (
        <div className="mrg-overlay">
          <div className="mrg-overlay-card" role="dialog" aria-modal="true" aria-labelledby="mrg-overlay-title">
            <button className="mrg-overlay-close" type="button" onClick={() => { setShowBuildClue(false); setShowSolveClue(false); setShowReminder(false); }} aria-label="Close"><X size={18} /></button>
            <div className="mrg-overlay-mark">{showReminder ? <Check size={28} /> : <CircleHelp size={28} />}</div>
            <h2 id="mrg-overlay-title">{showBuildClue ? `Bina ${problem.n1}` : showReminder ? "Nombor siap" : "Mula menolak"}</h2>
            <p>{showBuildClue ? "Seret atau klik blok dari bank ke ruang bina yang sepadan." : showReminder ? `Sekarang tolak ${problem.n2}. Kira dari unit ke puluh dan ratus.` : "Alihkan blok ke kawasan buang. Jika tidak cukup, pecahkan puluh atau ratus di ruang pinjam."}</p>
            <button className="mrg-overlay-action" type="button" onClick={() => { if (showReminder) setShowReminder(false); else { setShowBuildClue(false); setShowSolveClue(false); } }}>{showReminder ? "Mula menolak" : "Faham"}<ChevronRight size={18} /></button>
          </div>
        </div>
      )}
    </main>
  );
}

export default MinusRegroupGame;
