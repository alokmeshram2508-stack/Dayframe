/**
 * Built-in rule-based suggestion engine used when no external AI_API_KEY is configured
 * or when AI_PROVIDER=mock. Uses word-boundary matching so substrings inside unrelated words
 * (e.g. "ui" inside "prerequisites") never trigger the wrong domain playbook.
 */

const DOMAIN_PLAYBOOKS = [
  {
    match: /\b(api|backend|server|database|schema|bug|fix|code|react|frontend|deploy|test|auth|endpoint|migration|debug|node|express|mongodb|docker|git)\b/i,
    buildDescription: (title, categoryNote) =>
      `Implement and verify "${title}"${categoryNote} with clean error handling and test coverage.\n\nChecklist:\n- Confirm edge cases, input validation, and expected behavior\n- Implement changes cleanly across affected modules\n- Run automated tests and verify end-to-end`,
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
    match: /\b(java|python|javascript|typescript|spring|sql|html|css|dsa|algorithm|algorithms|kotlin|swift|golang|rust|php|study|learn|course|read|exam|practice|research|tutorial|certification|homework|assignment|programming)\b/i,
    buildDescription: (title, categoryNote) =>
      `Build practical fluency in "${title}"${categoryNote} through focused concept review and hands-on exercises.\n\nChecklist:\n- Review core fundamentals and key syntax\n- Build or trace small working examples\n- Summarize takeaways and tricky edge cases`,
    buildSteps: (title) => [
      `Set up tools and review core fundamentals for "${title}"`,
      'Work through key concepts with short, focused examples',
      `Build a small practice exercise or mini-project using "${title}"`,
      'Test edge cases and fix errors or gaps in understanding',
      'Summarize key notes and next topics to revisit',
    ],
    estimate: 60,
  },
  {
    match: /\b(design|ui|ux|wireframe|mockup|figma|layout|prototype|landing|logo|theme)\b/i,
    buildDescription: (title, categoryNote) =>
      `Design "${title}"${categoryNote} with clear visual hierarchy, accessible contrast, and responsive spacing.\n\nChecklist:\n- Gather layout references, copy, and constraints\n- Design key screens and interactive states\n- Review mobile fit, spacing, and contrast`,
    buildSteps: (title) => [
      `Define user flow and visual goals for "${title}"`,
      'Sketch key layout sections and component states',
      'Refine typography, spacing, and color hierarchy',
      'Check responsiveness on mobile and desktop widths',
      'Gather feedback and export final assets',
    ],
    estimate: 75,
  },
  {
    match: /\b(interview|resume|cv|portfolio|job|application|linkedin)\b|cover letter/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} with tailored, measurable highlights and a final accuracy check.\n\nChecklist:\n- Tailor content to the target role or audience\n- Highlight measurable outcomes and recent projects\n- Proofread formatting, dates, and links`,
    buildSteps: (title) => [
      `Review target role requirements for "${title}"`,
      'Select strongest projects, metrics, and talking points',
      'Update content for clarity and concise impact',
      'Proofread spelling, dates, and external links',
      'Save final copy and submit or schedule follow-up',
    ],
    estimate: 60,
  },
  {
    match: /\b(budget|invoice|tax|expense|bill|rent|payment|salary|finance|bank|accounting)\b/i,
    buildDescription: (title, categoryNote) =>
      `Handle "${title}"${categoryNote} accurately by verifying figures, due dates, and confirmation receipts.\n\nChecklist:\n- Cross-check amounts, dates, and account details\n- Process or reconcile pending line items\n- Save confirmation or updated ledger`,
    buildSteps: (title) => [
      `Gather statements, receipts, or amounts for "${title}"`,
      'Verify totals, deadlines, and account details',
      'Complete payment, filing, or spreadsheet update',
      'Save confirmation receipt or reference number',
    ],
    estimate: 35,
  },
  {
    match: /\b(report|doc|docs|slides|deck|presentation|proposal|write|article|blog|summary|review|meeting|agenda|notes)\b/i,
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
    match: /\b(call|email|reply|schedule|client|vendor|support|feedback)\b|follow up|reach out/i,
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
    match: /\b(buy|shop|grocery|groceries|order|errand|deliver|return|gift)\b|pick up/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} efficiently by listing exact items and confirming availability before ordering.\n\nChecklist:\n- Confirm quantities, sizes, or brand preferences\n- Check prices or delivery timing\n- Verify order or receipt once done`,
    buildSteps: (title) => [
      `List exact items and quantities needed for "${title}"`,
      'Check stock, prices, or store/delivery timing',
      'Place order or pick up items',
      'Confirm everything arrived and store receipt',
    ],
    estimate: 30,
  },
  {
    match: /\b(trip|travel|flight|hotel|book|vacation|itinerary|pack|visa)\b/i,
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
    match: /\b(clean|organize|declutter|repair|laundry|cook|maintenance)\b|meal prep|fix home/i,
    buildDescription: (title, categoryNote) =>
      `Complete "${title}"${categoryNote} in one focused block without getting sidetracked.\n\nChecklist:\n- Gather supplies or ingredients upfront\n- Tackle the main area or step first\n- Reset and put tools or items back in place`,
    buildSteps: (title) => [
      `Gather supplies or tools needed for "${title}"`,
      'Clear clutter or prep workspace first',
      'Complete the main task step by step',
      'Put away supplies and do a quick final check',
    ],
    estimate: 40,
  },
  {
    match: /\b(workout|gym|run|walk|yoga|health|doctor|dentist|sleep|meditate|fitness)\b/i,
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
    `Plan and complete "${title}"${categoryNote} with clear checkpoints.\n\nChecklist:\n- Confirm desired outcome and deadline for "${title}"\n- Gather any files, links, or materials needed\n- Review the finished result before closing`,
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
  if (/\b(urgent|asap|critical|blocker|outage|emergency|hotfix|overdue)\b|deadline today/i.test(title)) {
    return 'urgent';
  }
  if (/\b(important|client|launch|submit|release|interview|exam|tax|rent|deadline)\b/i.test(title)) {
    return providedPriority && providedPriority !== 'medium' ? providedPriority : 'high';
  }
  if (providedPriority) return providedPriority;
  if (/\b(someday|optional|wishlist|maybe|later)\b/i.test(title)) return 'low';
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
