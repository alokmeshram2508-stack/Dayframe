/**
 * Built-in intelligent suggestion engine used when no external AI_API_KEY is configured
 * or when AI_PROVIDER=mock. Produces domain-specific task drafts, action checklists,
 * and focus-aware priority rankings from the user's actual tasks.
 */

const DOMAIN_PLAYBOOKS = [
  {
    match: /(api|backend|server|database|schema|bug|fix|code|react|frontend|deploy|test|auth|endpoint|migration|debug)/i,
    buildDescription: (title, categoryNote) =>
      `Implement and verify "${title}"${categoryNote} with clean error handling and test coverage.\n\nChecklist:\n- Confirm edge cases, input validation, and expected API/UI behavior\n- Implement changes cleanly across affected modules\n- Run automated tests and verify end-to-end locally`,
    buildSteps: (title) => [
      `Review existing modules and requirements for "${title}"`,
      'Identify edge cases, validation rules, and dependencies',
      'Implement the core solution in clean, testable units',
      'Write or update tests covering success and error paths',
      'Verify behavior end-to-end before marking complete',
    ],
    estimate: 90,
  },
  {
    match: /(design|ui|ux|wireframe|mockup|figma|layout|prototype|landing|logo|theme)/i,
    buildDescription: (title, categoryNote) =>
      `Design "${title}"${categoryNote} with clear hierarchy, accessible contrast, and responsive layout across screen sizes.\n\nChecklist:\n- Gather inspiration, copy, and brand constraints\n- Draft layout and key visual states (empty, loading, error)\n- Review spacing, mobile fit, and contrast`,
    buildSteps: (title) => [
      `Define user flow and visual goals for "${title}"`,
      'Sketch key layout sections and component states',
      'Refine typography, spacing, and color hierarchy',
      'Check responsiveness on mobile and desktop widths',
      'Export assets or gather feedback for final polish',
    ],
    estimate: 75,
  },
  {
    match: /(interview|resume|cv|portfolio|job|application|cover letter|linkedin)/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} with tailored, quantifiable highlights and a final accuracy check.\n\nChecklist:\n- Tailor content to the specific role or audience\n- Highlight measurable outcomes and recent projects\n- Proofread formatting, links, and contact details`,
    buildSteps: (title) => [
      `Review target role requirements for "${title}"`,
      'Select strongest projects, metrics, and talking points',
      'Update content for clarity and impact',
      'Proofread spelling, dates, and external links',
      'Save final PDF/link and submit or schedule follow-up',
    ],
    estimate: 60,
  },
  {
    match: /(budget|invoice|tax|expense|bill|rent|payment|salary|finance|bank|accounting)/i,
    buildDescription: (title, categoryNote) =>
      `Handle "${title}"${categoryNote} accurately by verifying figures, due dates, and confirmation receipts.\n\nChecklist:\n- Cross-check amounts, dates, and account details\n- Process or reconcile pending line items\n- Archive confirmation or updated ledger`,
    buildSteps: (title) => [
      `Gather statements, receipts, or amounts for "${title}"`,
      'Verify totals, deadlines, and account details',
      'Complete payment, filing, or spreadsheet update',
      'Save confirmation receipt or reference number',
    ],
    estimate: 35,
  },
  {
    match: /(report|doc|slides|deck|presentation|proposal|write|article|blog|summary|review|meeting|agenda|notes)/i,
    buildDescription: (title, categoryNote) =>
      `Prepare "${title}"${categoryNote} so key takeaways, supporting numbers, and next actions are clear.\n\nChecklist:\n- Gather supporting metrics and source notes\n- Structure a concise outline before writing full copy\n- Proofread and share for review`,
    buildSteps: (title) => [
      `Confirm audience, key takeaway, and deadline for "${title}"`,
      'Collect supporting metrics, links, and source notes',
      'Outline the main sections and action items',
      'Write the full draft and tighten wording',
      'Proofread formatting and share with stakeholders',
    ],
    estimate: 60,
  },
  {
    match: /(study|learn|course|read|exam|practice|research|tutorial|certification|homework|assignment)/i,
    buildDescription: (title, categoryNote) =>
      `Work through "${title}"${categoryNote} with focused practice and concise notes for review.\n\nChecklist:\n- Cover core concepts without distractions\n- Work through examples or practice questions\n- Summarize takeaways and questions to revisit`,
    buildSteps: (title) => [
      `Define the specific scope and goal for "${title}"`,
      'Skim headings and key concepts to build context',
      'Study actively and capture brief summary notes',
      'Complete practice exercises or self-test without notes',
      'List weak spots to review in the next session',
    ],
    estimate: 50,
  },
  {
    match: /(call|email|reply|follow up|reach out|schedule|client|vendor|support|feedback)/i,
    buildDescription: (title, categoryNote) =>
      `Follow through on "${title}"${categoryNote} with clear talking points and next steps.\n\nChecklist:\n- Review prior context or thread history\n- Prepare key questions or decisions needed\n- Log outcome and any follow-up deadline`,
    buildSteps: (title) => [
      `Review prior notes or thread context for "${title}"`,
      'Jot down key points, questions, or asks',
      'Send message or hold the call',
      'Record decisions and set any follow-up reminder',
    ],
    estimate: 25,
  },
  {
    match: /(buy|shop|grocery|groceries|order|errand|pick up|deliver|return|gift)/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} efficiently by listing exact items and confirming availability before heading out or ordering.\n\nChecklist:\n- Confirm quantities, sizes, or brand preferences\n- Check budget or delivery timing\n- Verify order or receipt once done`,
    buildSteps: (title) => [
      `List exact items and quantities needed for "${title}"`,
      'Check stock, prices, or store/delivery timing',
      'Place order or pick up items',
      'Confirm everything arrived and store receipt',
    ],
    estimate: 30,
  },
  {
    match: /(trip|travel|flight|hotel|book|vacation|itinerary|pack|visa)/i,
    buildDescription: (title, categoryNote) =>
      `Organize "${title}"${categoryNote} with confirmed bookings, dates, and essential documents ready.\n\nChecklist:\n- Confirm travel dates, times, and cancellation terms\n- Save booking confirmations offline\n- Prepare packing or document checklist`,
    buildSteps: (title) => [
      `Confirm dates, budget, and constraints for "${title}"`,
      'Compare options and lock in key reservations',
      'Save confirmation numbers and itinerary offline',
      'Prepare required IDs, tickets, or packing list',
    ],
    estimate: 55,
  },
  {
    match: /(clean|organize|declutter|repair|fix home|laundry|cook|meal prep|maintenance)/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} in one focused block without getting sidetracked.\n\nChecklist:\n- Gather supplies or ingredients upfront\n- Tackle the main area or step first\n- Reset and put tools/items back in place`,
    buildSteps: (title) => [
      `Gather supplies or tools needed for "${title}"`,
      'Clear clutter or prep workspace first',
      'Complete the main task step by step',
      'Put away supplies and do a quick final check',
    ],
    estimate: 40,
  },
  {
    match: /(workout|gym|run|walk|yoga|health|doctor|dentist|sleep|meditate|fitness)/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} at a sustainable pace and keep track of consistency.\n\nChecklist:\n- Block a dedicated time slot\n- Prepare essentials ahead of time\n- Note how energy levels felt or any follow-up`,
    buildSteps: (title) => [
      `Block calendar time for "${title}"`,
      'Prepare essentials or gear ahead of time',
      'Start with a short warm-up or check-in',
      'Complete the session at a steady pace',
    ],
    estimate: 45,
  },
];

const DEFAULT_PLAYBOOK = {
  buildDescription: (title, categoryNote) =>
    `Plan and complete "${title}"${categoryNote} with clear checkpoints.\n\nChecklist:\n- Confirm desired outcome and deadline for "${title}"\n- Gather any files, links, or prerequisites\n- Review the finished result before closing`,
  buildSteps: (title) => [
    `Define the exact goal and deadline for "${title}"`,
    'Collect any information, links, or tools needed to start',
    `Complete the main work for "${title}"`,
    'Review details and resolve any remaining items',
    'Verify everything is done and close out follow-ups',
  ],
  estimate: 45,
};

const findDomainPlaybook = (text) =>
  text ? DOMAIN_PLAYBOOKS.find((entry) => entry.match.test(text)) || null : null;

const pickPlaybook = (primaryText, secondaryText = '') =>
  findDomainPlaybook(primaryText) || findDomainPlaybook(secondaryText) || DEFAULT_PLAYBOOK;

const inferPriority = (title, providedPriority) => {
  if (/(urgent|asap|critical|blocker|outage|emergency|deadline today|hotfix|overdue)/i.test(title)) {
    return 'urgent';
  }
  if (/(important|client|launch|submit|release|interview|exam|tax|rent|deadline)/i.test(title)) {
    return providedPriority && providedPriority !== 'medium' ? providedPriority : 'high';
  }
  if (providedPriority) return providedPriority;
  if (/(someday|optional|wishlist|maybe|later)/i.test(title)) return 'low';
  return 'medium';
};

const scoreTaskForBrief = (task, now, focusTokens) => {
  const rankMap = { urgent: 4, high: 3, medium: 2, low: 1 };
  let score = rankMap[task.priority] || 2;

  if (task.dueDate) {
    const dueMs = new Date(task.dueDate).getTime();
    if (dueMs < now) {
      score += 12;
    } else if (dueMs - now <= 48 * 60 * 60 * 1000) {
      score += 5;
    }
  }

  if (task.status === 'in_progress') {
    score += 2;
  }

  let matchedFocus = false;
  if (focusTokens.length > 0) {
    const haystack = `${task.title} ${task.description || ''} ${task.category?.name || ''}`.toLowerCase();
    matchedFocus = focusTokens.some((token) => haystack.includes(token));
    if (matchedFocus) {
      score += 20;
    }
  }

  return { score, matchedFocus };
};

export const mockAiProvider = {
  name: 'mock',

  async generateDescription({ title, categoryName, priority, context }) {
    const cleanTitle = title.trim();
    const combined = `${cleanTitle} ${categoryName || ''} ${context || ''}`;
    const playbook = pickPlaybook(cleanTitle, `${categoryName || ''} ${context || ''}`);
    const suggestedPriority = inferPriority(combined, priority);
    const categoryNote = categoryName ? ` (${categoryName})` : '';
    const extraLine = context ? `\n\nNotes: ${context}` : '';

    return {
      description: `${playbook.buildDescription(cleanTitle, categoryNote)}${extraLine}`,
      suggestedPriority,
      estimatedMinutes: playbook.estimate,
      provider: 'mock',
      mode: 'mock',
      notice: `Drafted from task details (~${playbook.estimate} min est.).`,
    };
  },

  async breakdownTask({ title, description, maxSteps = 5 }) {
    const cleanTitle = title.trim();
    const playbook = pickPlaybook(cleanTitle, description || '');
    const baseSteps = [...playbook.buildSteps(cleanTitle)];

    if (description && description.trim().length > 40 && baseSteps.length < maxSteps + 1) {
      const bulletMatches = description
        .split('\n')
        .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
        .filter((line) => line.length >= 6 && line.length <= 120 && !line.endsWith(':'));
      if (bulletMatches.length > 0) {
        baseSteps.splice(1, 0, bulletMatches[0]);
      }
    }

    const seen = new Set();
    const selected = [];
    for (const raw of baseSteps) {
      const text = raw.trim().slice(0, 240);
      const norm = text.toLowerCase();
      if (!text || seen.has(norm)) continue;
      seen.add(norm);
      selected.push({ text, completed: false });
      if (selected.length >= maxSteps) break;
    }

    return {
      steps: selected,
      summary: `Suggested ${selected.length} action steps.`,
      provider: 'mock',
      mode: 'mock',
      notice: `Suggested ${selected.length} action steps.`,
    };
  },

  async generateDailyBrief({ tasks, stats, focusArea }) {
    const openTasks = tasks.filter((task) => task.status !== 'completed');
    const now = Date.now();
    const focusTokens = String(focusArea || '')
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const overdue = openTasks.filter(
      (task) => task.dueDate && new Date(task.dueDate).getTime() < now
    );
    const urgentOrHigh = openTasks.filter(
      (task) => task.priority === 'urgent' || task.priority === 'high'
    );

    const scored = openTasks
      .map((task) => {
        const { score, matchedFocus } = scoreTaskForBrief(task, now, focusTokens);
        return { task, score, matchedFocus };
      })
      .sort((a, b) => b.score - a.score);

    const topEntries = scored.slice(0, 3);
    const topTasks = topEntries.map((item) => item.task);
    const hasFocusMatch = topEntries.some((item) => item.matchedFocus);

    let headline = 'Nothing urgent queued right now.';
    if (focusArea && hasFocusMatch) {
      const matchCount = scored.filter((item) => item.matchedFocus).length;
      headline = `${matchCount} open ${matchCount === 1 ? 'task matches' : 'tasks match'} "${focusArea}".`;
    } else if (overdue.length > 0) {
      headline = `${overdue.length} overdue ${overdue.length === 1 ? 'task needs' : 'tasks need'} attention today.`;
    } else if (urgentOrHigh.length > 0) {
      headline = `${urgentOrHigh.length} high-priority ${urgentOrHigh.length === 1 ? 'task is' : 'tasks are'} lined up next.`;
    } else if (openTasks.length > 0) {
      headline = `${openTasks.length} open ${openTasks.length === 1 ? 'task' : 'tasks'} · ${stats.summary.completionRate}% overall completion.`;
    }

    const tips = [];
    if (focusArea && !hasFocusMatch && openTasks.length > 0) {
      tips.push(`No open tasks directly matched "${focusArea}" — showing highest overall priorities.`);
    }
    if (overdue.length > 0) {
      tips.push(`Clear or reschedule "${overdue[0].title}" before starting new work.`);
    }
    if (topTasks[0] && (!topTasks[0].steps || topTasks[0].steps.length === 0)) {
      tips.push(`Break "${topTasks[0].title}" into 3–5 smaller steps to make starting easier.`);
    }
    if (stats.summary.inProgress > 3) {
      tips.push(`You have ${stats.summary.inProgress} tasks in progress — wrap up one before starting another.`);
    }
    if (tips.length === 0 && openTasks.length > 0) {
      tips.push('Batch smaller medium and low priority items into a single afternoon block.');
    }

    return {
      headline,
      focusRecommendation:
        topTasks.length > 0
          ? `Recommended starting point: "${topTasks[0].title}".`
          : 'Add your top tasks for today to build a prioritized focus list.',
      recommendedTasks: topEntries.map(({ task, matchedFocus }) => ({
        id: task.id,
        title: task.title,
        priority: task.priority,
        status: task.status,
        reason: matchedFocus
          ? `Matches "${focusArea}"`
          : task.dueDate && new Date(task.dueDate).getTime() < now
            ? 'Overdue'
            : `${task.priority} priority`,
      })),
      tips: tips.slice(0, 3),
      provider: 'mock',
      mode: 'mock',
      notice: '',
    };
  },
};
