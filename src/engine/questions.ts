import decisionsLexicon from './lexicons/decisions.json';
import vagueLexicon from './lexicons/vague.json';
import type { Finding, MessageTone, QuestionItem } from './types';

interface DecisionEntry {
  id: string;
  topic: string;
  question: string;
}

interface VagueEntry {
  term: string;
  questionHint: string;
}

const DECISIONS = decisionsLexicon as DecisionEntry[];
const VAGUE_MAP = new Map<string, string>(
  (vagueLexicon as VagueEntry[]).map((v) => [v.term.toLowerCase(), v.questionHint]),
);

function formatQuotedList(quotes: readonly string[]): string {
  const unique = [...new Set(quotes)];
  if (unique.length === 0) return '';
  if (unique.length === 1) return `"${unique[0]}"`;
  if (unique.length === 2) return `"${unique[0]}" and "${unique[1]}"`;
  return `${unique
    .slice(0, -1)
    .map((q) => `"${q}"`)
    .join(', ')}, and "${unique[unique.length - 1]}"`;
}

function decisionQuestionFor(finding: Finding): string {
  const direct = DECISIONS.find((d) => d.id === finding.id);
  if (direct) return direct.question;
  if (finding.id === 'decision:text-owner') {
    return 'You mentioned sending photos — who will write and provide the page text/copy?';
  }
  if (finding.id === 'decision:photos-owner') {
    return 'Who will provide the photos and visual assets for the site?';
  }
  return `Could you confirm ${finding.topic}?`;
}

function unclearQuestionFor(quotes: readonly string[], topic: string, fallbackReason: string): string {
  const quoted = formatQuotedList(quotes);
  if (!quoted) return fallbackReason;

  const firstLower = quotes[0]?.toLowerCase() ?? '';
  if (topic === 'deadline') {
    return `You said ${quoted}: what specific date or week do you need this delivered by?`;
  }
  if (topic === 'budget') {
    return `You said ${quoted}: what is your confirmed budget ceiling and currency?`;
  }
  if (topic === 'pages') {
    return `You said ${quoted}: what exact number and names of pages or screens should we include?`;
  }
  if (topic === 'revisions') {
    return `You said ${quoted}: how many rounds of revisions should be included?`;
  }
  if (topic === 'languages') {
    return `You said ${quoted}: which exact languages need to be supported?`;
  }
  if (topic === 'design-style') {
    return `You said ${quoted}: what visual style, colors, or 2–3 reference sites match what you have in mind?`;
  }
  if (topic === 'content owner') {
    return `You asked ${quoted}: would you like us to write the copy as part of the quote, or will your team supply it?`;
  }
  if (topic === 'done-criteria') {
    return `You said ${quoted}: what concrete checklist or sign-off criteria will mark this done?`;
  }

  const hint = VAGUE_MAP.get(firstLower);
  if (hint) {
    return `You said ${quoted}: ${hint}?`;
  }

  return `You said ${quoted}: could you clarify the exact requirement?`;
}

/**
 * Generates and prioritizes client questions from Unclear + Missing findings.
 * Merges related items (e.g. vague "modern" + missing design references, "quickly" + missing deadline),
 * always cites the client's quote when present, and sorts Priority 1 -> 2 -> 3.
 */
export function buildQuestions(findings: readonly Finding[]): QuestionItem[] {
  const unclear = findings.filter((f) => f.label === 'unclear');
  const missing = findings.filter((f) => f.label === 'missing');

  const buckets = new Map<
    string,
    {
      priority: 1 | 2 | 3;
      topic: string;
      unclearFindings: Finding[];
      missingFindings: Finding[];
    }
  >();

  const ensureBucket = (key: string, priority: 1 | 2 | 3, topic: string) => {
    const existing = buckets.get(key);
    if (existing) {
      if (priority < existing.priority) existing.priority = priority;
      return existing;
    }
    const created = { priority, topic, unclearFindings: [], missingFindings: [] };
    buckets.set(key, created);
    return created;
  };

  for (const f of unclear) {
    let key = `unclear:${f.id}`;
    let topic = f.topic;
    const priority: 1 | 2 | 3 = f.priority ?? 2;

    if (f.topic === 'deadline') {
      key = 'merge:deadline';
      topic = 'deadline';
    } else if (f.topic === 'budget') {
      key = 'merge:budget';
      topic = 'budget';
    } else if (f.topic === 'design-style') {
      key = 'merge:design-style';
      topic = 'design references';
    } else if (f.topic === 'pages') {
      key = 'merge:pages';
      topic = 'pages';
    } else if (f.topic === 'content owner' && f.aspect === 'text') {
      key = 'merge:text-owner';
      topic = 'text owner';
    } else if (f.topic === 'done-criteria') {
      key = 'merge:done';
      topic = 'done criteria';
    }

    ensureBucket(key, priority, topic).unclearFindings.push(f);
  }

  for (const f of missing) {
    let key = `missing:${f.id}`;
    let priority: 1 | 2 | 3 = f.priority ?? 2;

    if (f.id === 'decision:deadline') key = 'merge:deadline';
    else if (f.id === 'decision:budget') key = 'merge:budget';
    else if (f.id === 'decision:references') {
      key = 'merge:design-style';
      // Keep pure missing references at P3, or keep merged style bucket at its existing priority
      priority = buckets.get(key)?.priority ?? f.priority ?? 3;
    } else if (f.id === 'decision:pages') key = 'merge:pages';
    else if (f.id === 'decision:text-owner') key = 'merge:text-owner';
    else if (f.id === 'decision:done') key = 'merge:done';

    ensureBucket(key, priority, f.topic).missingFindings.push(f);
  }

  const questions: QuestionItem[] = [];

  for (const [key, bucket] of buckets.entries()) {
    const allFindings = [...bucket.unclearFindings, ...bucket.missingFindings];
    const findingIds = allFindings.map((f) => f.id);
    const quotes = bucket.unclearFindings
      .map((f) => f.quote)
      .filter((q): q is string => Boolean(q));

    let questionText: string;
    let reason: string;

    if (bucket.unclearFindings.length > 0) {
      const firstUnclear = bucket.unclearFindings[0]!;
      const topicForPrompt =
        key === 'merge:design-style'
          ? 'design-style'
          : key === 'merge:done'
            ? 'done-criteria'
            : firstUnclear.topic;
      questionText = unclearQuestionFor(quotes, topicForPrompt, firstUnclear.reason);
      reason = allFindings.map((f) => f.reason).join(' ');
    } else {
      const firstMissing = bucket.missingFindings[0]!;
      questionText = decisionQuestionFor(firstMissing);
      reason = firstMissing.reason;
    }

    questions.push({
      id: `q:${key}`,
      priority: bucket.priority,
      topic: bucket.topic,
      question: questionText,
      findingIds,
      quotes: [...new Set(quotes)],
      reason,
    });
  }

  return questions.sort((a, b) => a.priority - b.priority);
}

export function formatQuestionsWithTone(
  questions: readonly QuestionItem[],
  tone: MessageTone = 'whatsapp',
): string {
  if (questions.length === 0) {
    if (tone === 'formal') {
      return 'Dear [Client name],\n\nThank you for sharing your project brief. All core scope items appear clearly defined and ready to proceed.\n\nSincerely,\n[Your name]';
    }
    return 'Hi [Client name], thanks for sending this over — everything in your request looks clear and confirmed! — [Your name]';
  }

  const numbered = questions.map((q, idx) => `${idx + 1}. ${q.question}`);

  if (tone === 'whatsapp') {
    return [
      'Hi [Client name]! Thanks for sharing the details.',
      'Before I lock the scope and timeline, could you clarify these quick points?',
      '',
      ...numbered,
      '',
      'Reply whenever convenient and I will send the updated plan. — [Your name]',
    ].join('\n');
  }

  if (tone === 'email') {
    return [
      'Subject: Quick clarifying questions before finalizing your project brief',
      '',
      'Hi [Client name],',
      '',
      'Thank you for sending over your requirements. To avoid guessing and make sure our quote matches what you have in mind, could you please confirm the following points?',
      '',
      ...numbered,
      '',
      'Once you share these details, I will send across the confirmed brief and delivery schedule.',
      '',
      'Best regards,',
      '[Your name]',
    ].join('\n');
  }

  return [
    'Subject: Project Scope & Requirements Clarification Request',
    '',
    'Dear [Client name],',
    '',
    'Thank you for providing your project request. Prior to finalizing the formal scope of work, schedule, and commercial estimate, please confirm the unresolved items listed below:',
    '',
    ...numbered,
    '',
    'Nothing beyond your explicitly stated items has been assumed in our draft brief. Please let us know your confirmation on each point above.',
    '',
    'Sincerely,',
    '[Your name]',
  ].join('\n');
}

export function formatQuestionsAsMessage(questions: readonly QuestionItem[]): string {
  return formatQuestionsWithTone(questions, 'whatsapp');
}
