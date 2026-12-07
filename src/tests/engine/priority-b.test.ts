import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine/analyze';
import { buildConfirmationSheet } from '../../engine/confirmation';
import { explainFinding } from '../../engine/explain';
import { applyUserOverrides, type UserOverride } from '../../engine/overrides';
import { parseAndValidateCustomWordsJson } from '../../ui/utils/customDictionary';

describe('Priority B engine: Why this, Teach the desk, and My words', () => {
  it('3.1 explainFinding provides rule metadata, offsets, whatWouldConfirm, and searchedCues', () => {
    const res = analyze('Build a modern website quickly');
    const vague = res.findings.find((f) => f.label === 'unclear' && f.quote === 'modern');
    expect(vague).toBeDefined();
    const vagueExp = explainFinding(vague!);
    expect(vagueExp.ruleId).toContain('vague');
    expect(vagueExp.matchedBy).toContain('modern');
    expect(vagueExp.offsets).toBe(`chars ${vague!.start}–${vague!.end}`);
    expect(vagueExp.whatWouldConfirm).toBeTruthy();

    const missing = res.findings.find((f) => f.label === 'missing' && f.topic === 'budget');
    expect(missing).toBeDefined();
    const missingExp = explainFinding(missing!);
    expect(missingExp.searchedCues.length).toBeGreaterThan(0);
    expect(missingExp.whatWouldConfirm).toBeNull();
  });

  it('3.2 applyUserOverrides preserves exact-slice quotes, updates brief/confirmation, supports demote/dismiss, and drops mismatched overrides on text edits', () => {
    const input = 'Need a portal for alumni and an internal dashboard by 15 Dec.';
    const base = analyze(input);

    const start = input.indexOf('internal dashboard');
    const end = start + 'internal dashboard'.length;
    const addOv: UserOverride = {
      kind: 'add',
      id: 'user:add:1',
      start,
      end,
      quote: 'internal dashboard',
      label: 'confirmed',
      category: 'deliverable',
      topic: 'dashboard',
    };

    const confirmedDate = base.findings.find((f) => f.label === 'confirmed' && f.category === 'date');
    expect(confirmedDate).toBeDefined();
    const demoteOv: UserOverride = {
      kind: 'demote',
      id: 'user:demote:1',
      targetFindingId: confirmedDate!.id,
    };

    const applied = applyUserOverrides(base, [addOv, demoteOv]);
    expect(applied.droppedCount).toBe(0);

    const added = applied.analysis.findings.find((f) => f.id === 'user:add:1');
    expect(added).toBeDefined();
    expect(added!.source).toBe('user');
    expect(input.slice(added!.start!, added!.end!)).toBe(added!.quote);

    const sheet = buildConfirmationSheet(applied.analysis.findings, applied.analysis.questions);
    const userRow = sheet.confirmedRows.find((r) => r.quote === 'internal dashboard');
    expect(userRow?.source).toBe('user');

    // Demoted date is no longer in Confirmed brief
    const demoted = applied.analysis.findings.find((f) => f.id === confirmedDate!.id);
    expect(demoted?.label).toBe('unclear');
    expect(applied.analysis.brief.dates.value).not.toContain(confirmedDate!.quote!);

    // Re-running on modified text drops invalid offsets cleanly
    const editedBase = analyze('Completely different short message');
    const reapplied = applyUserOverrides(editedBase, [addOv]);
    expect(reapplied.droppedCount).toBe(1);
    expect(reapplied.activeOverrides.length).toBe(0);
  });

  it('3.3 custom vague-word dictionary flags terms with matchedBy="your dictionary" and validates JSON strictly', () => {
    const res = analyze('Just a minor polish to make it pop.', {
      customVagueTerms: ['minor polish', 'make it pop'],
    });
    const customFindings = res.findings.filter((f) => f.matchedBy === 'your dictionary');
    expect(customFindings.length).toBe(2);
    expect(customFindings.every((f) => f.label === 'unclear')).toBe(true);
    for (const f of customFindings) {
      expect(res.input.slice(f.start!, f.end!)).toBe(f.quote);
    }

    expect(parseAndValidateCustomWordsJson('{"version":1,"words":["quick tweak"]}').ok).toBe(true);
    expect(parseAndValidateCustomWordsJson('{"version":1,"words":["<script>alert(1)</script>"]}').ok).toBe(false);
    expect(parseAndValidateCustomWordsJson('["not-versioned"]').ok).toBe(false);
  });
});
