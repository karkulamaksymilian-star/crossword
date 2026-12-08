import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Crossword, cells, clues } from '../src/Crossword.jsx';

afterEach(cleanup);
const renderCrossword = () => render(React.createElement(Crossword));
const inputsIn = container => [...container.querySelectorAll('.cell input')];

describe('krzyżówka', () => {
  it('zawiera co najmniej osiem haseł poziomych i pionowych', () => {
    renderCrossword();
    expect(clues.length).toBeGreaterThanOrEqual(8);
    expect(clues.some(word => word.direction === 'across')).toBe(true);
    expect(clues.some(word => word.direction === 'down')).toBe(true);
    expect(screen.getAllByRole('button', { name: /liter/ }).length).toBe(10);
  });

  it('tworzy tyle pól, ile liter znajduje się w diagramie', () => {
    const { container } = renderCrossword();
    expect(inputsIn(container)).toHaveLength(cells.size);
  });

  it('zaznacza pięć pól hasła React po wybraniu jego definicji', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    const clue = screen.getByRole('button', { name: /Biblioteka do budowania interfejsów/ });
    await user.click(clue);
    expect(clue).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelectorAll('.cell.in-selected')).toHaveLength(5);
    expect(container.querySelector('.cell.active')).toBeInTheDocument();
  });

  it('kliknięcie numerowanego pola wybiera hasło zaczynające się w tym polu', async () => {
    const user = userEvent.setup();
    renderCrossword();
    const startsCompiler = screen.getByLabelText('Pole 5, 6');
    await user.click(startsCompiler);
    expect(screen.getByRole('button', { name: /Program tłumaczący kod/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Wydzielony, wywoływalny/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('wpisywanie przechodzi do następnej kratki i przyjmuje jedną literę', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    const inputs = inputsIn(container);
    await user.click(inputs[0]);
    await user.keyboard('ab');
    expect(inputs[0]).toHaveValue('A');
    expect(inputs[1]).toHaveValue('B');
    expect(document.activeElement).toBe(inputs[2]);
  });

  it('odrzuca cyfrę i pozostaje w aktywnej kratce', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    const input = inputsIn(container)[0];
    await user.click(input);
    await user.keyboard('7');
    expect(input).toHaveValue('');
    expect(document.activeElement).toBe(input);
  });

  it('nadpisuje literę i nie wymaga wcześniejszego kasowania', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    const input = inputsIn(container)[0];
    await user.click(input);
    await user.keyboard('j');
    await user.click(input);
    await user.keyboard('z');
    expect(input).toHaveValue('Z');
  });

  it('Backspace i Delete czyszczą kratkę bez zmiany jej fokusu', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    const input = inputsIn(container)[0];
    await user.click(input);
    await user.keyboard('j');
    await user.click(input);
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('');
    expect(document.activeElement).toBe(input);
    await user.keyboard('z');
    await user.click(input);
    await user.keyboard('{Delete}');
    expect(input).toHaveValue('');
    expect(document.activeElement).toBe(input);
  });

  it('przycisk Sprawdź oznacza błędną literę na czerwono', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    await user.click(inputsIn(container)[0]);
    await user.keyboard('z');
    await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
    expect(container.querySelector('.cell.wrong')).toBeInTheDocument();
  });

  it('Pokaż rozwiązanie wypełnia wszystkie pola poprawnymi literami', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    await user.click(screen.getByRole('button', { name: 'Pokaż rozwiązanie' }));
    expect(container.querySelectorAll('.cell.correct')).toHaveLength(cells.size);
    expect(inputsIn(container).every(input => input.value.length === 1)).toBe(true);
  });

  it('Wyczyść usuwa wpisane litery i zaznaczenie hasła', async () => {
    const user = userEvent.setup();
    const { container } = renderCrossword();
    await user.click(screen.getByRole('button', { name: /System kontroli wersji/ }));
    await user.keyboard('g');
    await user.click(screen.getByRole('button', { name: 'Wyczyść' }));
    expect(inputsIn(container).every(input => input.value === '')).toBe(true);
    expect(container.querySelector('.cell.in-selected')).toBeNull();
  });
});
