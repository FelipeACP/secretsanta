import { Participant, Rule } from '../types';
import { checkRules } from './generatePairs';

export interface ParseSuccess {
  ok: true;
  participants: Record<string, Participant>;
}

export interface ParseError {
  ok: false;
  line: number;
  key: string;
  values?: Record<string, string>;
}

export type ParseResult = ParseSuccess | ParseError;

export function formatParticipantText(participants: Record<string, Participant>): string {
  return Object.values(participants).map(participant => {
    const mustRules = participant.rules
      .filter(r => r.type === 'must')
      .map(r => `=${participants[r.targetParticipantId]?.name ?? ''}`);

    const mustNotRules = participant.rules
      .filter(r => r.type === 'mustNot')
      .map(r => `!${participants[r.targetParticipantId]?.name ?? ''}`);

    const phonePart = participant.phone?.trim()
      ? [`[${participant.phone.trim()}]`]
      : [];

    const hintPart = participant.hint
      ? [`(${participant.hint})`]
      : [];

    return `${[participant.name, ...phonePart, ...hintPart, ...mustRules, ...mustNotRules].join(' ')}\n`;
  }).join('');
}

const MARKER = /[!=\[(]/;

export function parseParticipantsText(input: string, existingParticipants?: Record<string, Participant>): ParseResult {
  const lines = input.split('\n').map(line => line.trim());
  const result: Record<string, Participant> = {};
  const nameToId: Record<string, string> = {};

  const existingByName = new Map<string, Participant>();
  if (existingParticipants) {
    for (const [key, participant] of Object.entries(existingParticipants)) {
      existingByName.set(participant.name, participant);
      existingByName.set(key, participant);
    }
  }

  const parsedLines: {
    line: number,
    name: string,
    phone?: string,
    hint?: string,
    extra: string[],
  }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;

    let splitIndex = MARKER.exec(line)?.index;

    const name = typeof splitIndex === 'number'
      ? line.slice(0, splitIndex).trim()
      : line.trim();

    let phone: string | undefined;
    let hint: string | undefined;

    if (typeof splitIndex === 'number') {
      let cursor: number = splitIndex;
      while (cursor < line.length) {
        while (cursor < line.length && /\s/.test(line[cursor])) {
          cursor++;
        }

        if (line[cursor] === '[') {
          const endBracket = line.indexOf(']', cursor + 1);
          if (endBracket === -1) {
            phone = line.slice(cursor + 1).trim();
            cursor = line.length;
          } else {
            phone = line.slice(cursor + 1, endBracket).trim();
            cursor = endBracket + 1;
          }
        } else if (line[cursor] === '(') {
          let depth = 1;
          let j: number = cursor + 1;

          while (depth > 0 && j < line.length) {
            if (line[j] === '(') depth++;
            if (line[j] === ')') depth--;
            j++;
          }

          hint = line.slice(cursor + 1, j - 1);
          cursor = j;
        } else {
          break;
        }
      }
      splitIndex = cursor;
    }

    const remainingPart = line.slice(splitIndex);
    const parts = remainingPart
      .trim()
      .split(/([!=])/)
      .map(part => part.trim());

    if (!name) {
      return { ok: false, line: i + 1, key: 'errors.emptyName' };
    }

    parsedLines.push({ 
      line: i + 1, 
      name: name.trim(), 
      phone: phone?.trim() || undefined,
      hint: hint?.trim() || undefined,
      extra: parts.filter(Boolean)
    });
  }

  // First pass: create participants and build name-to-id mapping
  for (const {line, name, phone, hint} of parsedLines) {
    if (nameToId[name]) {
      return { 
        ok: false, 
        line,
        key: 'errors.duplicateName',
        values: { name } 
      };
    }

    const existing = existingByName.get(name);
    const id = existing?.id ?? crypto.randomUUID();
    nameToId[name] = id;
    result[id] = { id, name, phone, hint, rules: [] };
  }

  // Second pass: process rules
  for (const {line, name, extra} of parsedLines) {
    const id = nameToId[name];
    const rules: Rule[] = [];

    for (let j = 0; j + 1 < extra.length; j += 2) {
      const targetName = extra[j + 1];
      if (!targetName) {
        continue;
      }

      const targetId = nameToId[targetName];
      if (!targetId) {
        return { 
          ok: false, 
          line,
          key: 'errors.unknownParticipant',
          values: { name: targetName } 
        };
      }

      rules.push({
        type: extra[j] === '=' ? 'must' : 'mustNot',
        targetParticipantId: targetId
      });
    }

    const validationError = checkRules(rules);
    if (validationError) {
      return { 
        ok: false, 
        line,
        key: validationError 
      };
    }

    result[id].rules = rules;
  }

  return { ok: true, participants: result };
} 
