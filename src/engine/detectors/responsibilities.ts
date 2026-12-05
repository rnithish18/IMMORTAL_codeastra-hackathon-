import type { CleanSegment } from '../sentences';
import type { Finding, NormalizedInput } from '../types';
import { createFindingFromClean, overlapsAny, type SpanLike } from './shared';

const CLAUSE_BODY =
  '(?:[^.!?\n;]|,(?!\\s*(?:i|we|you|client|the client|they|it|budget|deadline|target|please|also|must|should)\\b))*';

const DECLARATIVE_PATTERNS = [
  new RegExp(
    `\\b(?:i|we|my team|our team|the client|client)\\s+(?:will|'ll|am going to|are going to|can|shall)\\s+(?:send|provide|share|give|supply|upload|write|prepare|handle|manage|take care of|arrange|buy|purchase|host|deploy|approve|review|pay)\\b${CLAUSE_BODY}`,
    'gi',
  ),
  new RegExp(
    `\\b(?:client|i|we)\\s+(?:provides?|sends?|shares?|handles?|manages?|owns?|writes?|approves?)\\s+${CLAUSE_BODY}`,
    'gi',
  ),
  new RegExp(
    `\\b(?:you|your team|developer|designer|agency|freelancer)\\s+(?:will|need to|have to|must|should)\\s+(?:send|provide|share|write|create|handle|manage|host|deploy|set up|setup|design|build|include|take care of)\\b${CLAUSE_BODY}`,
    'gi',
  ),
];

const QUESTION_PATTERNS = [
  /\b(?:can|could|will|would)\s+you\s+(?:also\s+)?(?:write|provide|create|handle|manage|buy|set up|setup|host|deploy|source|prepare)\b[^.!?\n?]*\??/gi,
];

function classifyResponsibility(clause: string): {
  topic: string;
  aspect: string;
  summary: string;
} {
  const lower = clause.toLowerCase();
  const contentAspects: string[] = [];

  if (/\b(?:photos?|images?|pictures?|photography|media|videos?)\b/.test(lower)) {
    contentAspects.push('photos');
  }
  if (/\b(?:text|copy|content|write-?up|wording|descriptions?|articles?)\b/.test(lower)) {
    contentAspects.push('text');
  }
  if (/\b(?:logo|brand(?:ing)?|brand assets?|colors?|colours?)\b/.test(lower)) {
    contentAspects.push('logo');
  }

  if (contentAspects.length > 0) {
    return {
      topic: 'content owner',
      aspect: contentAspects.join(','),
      summary: `Content ownership stated (${contentAspects.join(' & ')}).`,
    };
  }
  if (/\b(?:domain|hosting|server|deploy(?:ment)?|dns|ssl)\b/.test(lower)) {
    return { topic: 'hosting', aspect: 'hosting', summary: 'Hosting/domain responsibility stated.' };
  }
  if (/\b(?:approv(?:e|al)|sign[- ]?off|final say|review)\b/.test(lower)) {
    return { topic: 'approver', aspect: 'approval', summary: 'Approval responsibility stated.' };
  }
  if (/\b(?:pay(?:ment)?|advance|milestone|invoice)\b/.test(lower)) {
    return { topic: 'payment', aspect: 'payment', summary: 'Payment responsibility stated.' };
  }

  return { topic: 'responsibility', aspect: 'general', summary: 'Responsibility split stated.' };
}

export function detectResponsibilities(
  norm: NormalizedInput,
  segments: CleanSegment[],
): Finding[] {
  const findings: Finding[] = [];
  const covered: SpanLike[] = [];

  for (const seg of segments) {
    for (const re of QUESTION_PATTERNS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.cleanText)) !== null) {
        const cleanStart = seg.cleanStart + m.index;
        const cleanEnd = cleanStart + m[0].length;
        if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

        const info = classifyResponsibility(m[0]);
        const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'unclear',
          category: 'responsibility',
          topic: info.topic,
          aspect: info.aspect,
          reason: 'Client asked whether you can take this on; responsibility and cost are not yet confirmed.',
          detectorId: 'responsibilities:question',
          priority: 1,
        });
        if (f) {
          findings.push(f);
          covered.push({ start: cleanStart, end: cleanEnd });
        }
      }
    }

    for (const re of DECLARATIVE_PATTERNS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.cleanText)) !== null) {
        const cleanStart = seg.cleanStart + m.index;
        const cleanEnd = cleanStart + m[0].length;
        if (overlapsAny(cleanStart, cleanEnd, covered)) continue;

        // Avoid capturing "you need to build a modern website" as a duplicate of deliverable when no specific non-deliverable responsibility is stated
        const info = classifyResponsibility(m[0]);
        if (
          /^(?:you|your team)\s+(?:need to|have to|should|must|will)\s+(?:design|build)\b/i.test(m[0]) &&
          info.aspect === 'general'
        ) {
          continue;
        }

        const f = createFindingFromClean(norm, cleanStart, cleanEnd, {
          label: 'confirmed',
          category: 'responsibility',
          topic: info.topic,
          aspect: info.aspect,
          reason: info.summary,
          detectorId: 'responsibilities:confirmed',
        });
        if (f) {
          findings.push(f);
          covered.push({ start: cleanStart, end: cleanEnd });
        }
      }
    }
  }

  return findings;
}
