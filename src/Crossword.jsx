import React, { useMemo, useRef, useState } from 'react';
export const clues = [
  { id: 1, answer: 'FUNKCJA', direction: 'across', row: 4, col: 2, clue: 'Wydzielony, wywoływalny fragment kodu' },
  { id: 2, answer: 'KOMPILATOR', direction: 'down', row: 4, col: 5, clue: 'Program tłumaczący kod źródłowy na maszynowy' },
  { id: 3, answer: 'REACT', direction: 'down', row: 12, col: 7, clue: 'Biblioteka do budowania interfejsów od Mety' },
  { id: 4, answer: 'SERWER', direction: 'across', row: 13, col: 3, clue: 'Komputer udostępniający usługi w sieci' },
  { id: 5, answer: 'PĘTLA', direction: 'down', row: 0, col: 8, clue: 'Instrukcja powtarzająca fragment kodu' },
  { id: 6, answer: 'GIT', direction: 'across', row: 2, col: 6, clue: 'System kontroli wersji' },
  { id: 7, answer: 'BŁĄD', direction: 'down', row: 8, col: 3, clue: 'Polska nazwa bug-a' },
  { id: 8, answer: 'ZMIENNA', direction: 'across', row: 6, col: 4, clue: 'Nazwane miejsce w pamięci na dane' },
  { id: 9, answer: 'TABLICA', direction: 'across', row: 8, col: 1, clue: 'Uporządkowana kolekcja elementów' },
  { id: 10, answer: 'JAVASCRIPT', direction: 'across', row: 0, col: 0, clue: 'Język skryptowy działający w przeglądarce' },
];
const coord = (word, index) => `${word.row + (word.direction === 'down' ? index : 0)}-${word.col + (word.direction === 'across' ? index : 0)}`;
export const cells = (() => {
  const map = new Map();
  clues.forEach(word => [...word.answer].forEach((letter, i) => {
    const key = coord(word, i);
    const cell = map.get(key) || { key, letter, starts: [], words: [] };
    const plain = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (cell.letter !== letter && plain(cell.letter) !== plain(letter)) throw new Error(`Niezgodne litery w polu ${key}`);
    if (word.direction === 'across') cell.letter = letter;
    if (i === 0) cell.starts.push(word.id);
    cell.words.push(word.id);
    map.set(key, cell);
  }));
  return map;
})();

function Crossword() {
  const [values, setValues] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const selectedIdRef = useRef(null);
  const [activeKey, setActiveKey] = useState(null);
  const [checked, setChecked] = useState(false);
  const inputs = useRef({});
  const occupiedRows = useMemo(() => [...Array(17)].map((_, r) => [...Array(15)].map((_, c) => cells.has(`${r}-${c}`))), []);
  const selected = clues.find(word => word.id === selectedId);
  const chooseWord = id => {
    selectedIdRef.current = id;
    setSelectedId(id);
  };
  const selectClue = word => {
    chooseWord(word.id);
    const key = coord(word, 0);
    setActiveKey(key);
    requestAnimationFrame(() => inputs.current[key]?.focus());
  };
  const selectCell = (cell, key) => {
    // A numbered square always selects the word that starts there.
    const currentId = selectedIdRef.current;
    const wordId = cell.starts[0] ?? (currentId && cell.words.includes(currentId) ? currentId : cell.words[0]);
    chooseWord(wordId);
    setActiveKey(key);
    if (document.activeElement !== inputs.current[key]) inputs.current[key]?.focus();
  };
  const putLetter = (key, raw) => {
    const letter = raw.normalize('NFC').replace(/[^a-ząćęłńóśźż]/gi, '').slice(-1).toLocaleUpperCase('pl-PL');
    setValues(current => ({ ...current, [key]: letter }));
    setChecked(false);
    return letter;
  };
  const clearLetter = key => {
    setValues(current => ({ ...current, [key]: '' }));
    setChecked(false);
  };
  const moveInWord = (key, delta, skipFilled = false) => {
    const cell = cells.get(key);
    const currentId = selectedIdRef.current;
    const word = clues.find(item => item.id === currentId && cell.words.includes(item.id))
      || clues.find(item => item.id === (cell.starts[0] ?? cell.words[0]));
    if (!word) return;
    if (selectedIdRef.current !== word.id) chooseWord(word.id);
    const index = [...word.answer].findIndex((_, i) => coord(word, i) === key);
    let nextIndex = index + delta;
    while (nextIndex >= 0 && nextIndex < word.answer.length) {
      const nextKey = coord(word, nextIndex);
      if (!skipFilled || !values[nextKey]) {
        inputs.current[nextKey]?.focus();
        return;
      }
      nextIndex += delta;
    }
  };
  const statusFor = key => {
    if (!checked) return '';
    const cell = cells.get(key);
    const hasValue = Boolean(values[key]);
    const correct = cell.words.every(id => {
      const word = clues.find(item => item.id === id);
      const index = [...word.answer].findIndex((_, i) => coord(word, i) === key);
      const plain = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return plain(values[key] || '') === plain(word.answer[index]);
    });
    return hasValue && correct ? 'correct' : hasValue ? 'wrong' : '';
  };
  const check = () => setChecked(true);
  const solution = () => {
    const solved = {};
    cells.forEach((cell, key) => { solved[key] = cell.letter; });
    setValues(solved); setChecked(true);
  };
  const clear = () => { setValues({}); setChecked(false); selectedIdRef.current = null; setSelectedId(null); setActiveKey(null); };

  return <main className="page">
    <section className="workspace" aria-label="Krzyżówka i definicje">
      <div className="board-card">
        <div className="grid-wrap"><div className="grid" role="grid" aria-label="Plansza krzyżówki">
          {occupiedRows.flatMap((row, r) => row.map((occupied, c) => {
            if (!occupied) return <span key={`${r}-${c}`} className="empty" aria-hidden="true"/>;
            const key = `${r}-${c}`, cell = cells.get(key);
            const inSelected = selected && [...selected.answer].some((_, i) => coord(selected, i) === key);
            const classes = ['cell', inSelected && 'in-selected', activeKey === key && 'active', statusFor(key)].filter(Boolean).join(' ');
            return <div key={key} className={classes}>
              {cell.starts.length > 0 && <span className="number">{cell.starts[0]}</span>}
              <input aria-label={`Pole ${r + 1}, ${c + 1}`} maxLength={1} value={values[key] || ''} ref={el => { inputs.current[key] = el; }}
                onFocus={() => {
                  setActiveKey(key);
                  const currentId = selectedIdRef.current;
                  const wordId = currentId && cell.words.includes(currentId) ? currentId : (cell.starts[0] ?? cell.words[0]);
                  chooseWord(wordId);
                }}
                onClick={() => selectCell(cell, key)}
                onChange={event => { const letter = putLetter(key, event.target.value); if (letter) moveInWord(key, 1); }}
                onKeyDown={event => {
                  if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); if (values[key]) clearLetter(key); return; }
                  if (/^[a-ząćęłńóśźż]$/i.test(event.key)) {
                    event.preventDefault();
                    putLetter(key, event.key);
                    moveInWord(key, 1);
                    return;
                  }
                  const word = clues.find(item => item.id === selectedIdRef.current);
                  if (event.key === 'Enter' && values[key]) { event.preventDefault(); moveInWord(key, 1, true); return; }
                  if (word?.direction === 'across' && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) { event.preventDefault(); moveInWord(key, event.key === 'ArrowRight' ? 1 : -1); }
                  if (word?.direction === 'down' && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); moveInWord(key, event.key === 'ArrowDown' ? 1 : -1); }
                }} />
            </div>;
          }))}
        </div></div>
        <div className="board-footer"><div className="actions"><button className="button primary" onClick={check}>Sprawdź</button><button className="button" onClick={solution}>Pokaż rozwiązanie</button><button className="button subtle" onClick={clear}>Wyczyść</button></div><span className="counter" aria-live="polite">{Object.values(values).filter(Boolean).length}<span> / {cells.size} liter</span></span></div>
        {checked && <p className="feedback" role="status">Podświetlone pola pokazują poprawne i błędne litery.</p>}
      </div>
      <aside className="clues-card">
        {['across','down'].map(direction => <section className="clue-group" key={direction}><h4>{direction === 'across' ? 'Poziomo' : 'Pionowo'}<span>{clues.filter(w => w.direction === direction).length}</span></h4>
          {clues.filter(w => w.direction === direction).map(word => <button key={word.id} className={`clue ${selectedId === word.id ? 'chosen' : ''}`} onClick={() => selectClue(word)} aria-pressed={selectedId === word.id}>
            <span className="clue-num">{word.id}</span><span className="clue-text">{word.clue}<small>{word.answer.length} liter</small></span><span className="chevron">↗</span>
          </button>)}
        </section>)}
      </aside>
    </section>

  </main>;
}

export { Crossword };


