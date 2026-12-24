import { type Lang, type Line } from '../line';
import { en, type Text } from './en';
import { es } from './es';
import { ko } from './ko';

export { en, type Text };
export const TEXTS: Readonly<Record<Lang, Text>> = { en, ko, es };

export const write = (line: Line, text: Text): string => ('fact' in line ? text.fact(line) : line[text.lang]);
