import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp, defaultFrontendDist } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { loadEnv } from '../src/config/env.js';
import { Category } from '../src/models/Category.js';
import { Task } from '../src/models/Task.js';
import { User } from '../src/models/User.js';

const testConfig = {
  nodeEnv: 'test',
  port: 0,
  clientUrl: 'http://localhost:5173',
  mongodbUri: 'memory',
  allowMemoryFallback: true,
  jwtSecret: crypto.randomBytes(32).toString('hex'),
  jwtExpiresIn: '1d',
  ai: {
    provider: 'mock',
    apiKey: '',
    model: '',
    baseUrl: '',
    timeoutMs: 5000,
  },
};

let app;

before(async () => {
  await connectDatabase(testConfig);
  app = createApp(testConfig);
});

after(async () => {
  await disconnectDatabase();
});

beforeEach(async () => {
  await Promise.all([Task.deleteMany({}), Category.deleteMany({}), User.deleteMany({})]);
});

const registerUser = async (overrides = {}) => {
  const userPayload = {
    name: 'Alice Johnson',
    email: `alice-${crypto.randomUUID().slice(0, 8)}@example.com`,
    password: 'Password123!',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(userPayload);
  return { res, userPayload };
};

describe('Health & Auth API', () => {
  it('returns system health with connected database and mock AI metadata', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database, 'connected');
    assert.equal(res.body.data.aiMode, 'mock');
  });

  it('registers a user, seeds starter categories, hides password, and prevents duplicate emails', async () => {
    const { res, userPayload } = await registerUser();
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, userPayload.email.toLowerCase());
    assert.equal(res.body.data.user.password, undefined);

    const catRes = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${res.body.data.token}`);
    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.data.categories.length, 4);

    const dupRes = await request(app).post('/api/auth/register').send(userPayload);
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.error.code, 'EMAIL_IN_USE');
  });

  it('validates login credentials and rejects unauthorized or invalid JWT requests', async () => {
    const { userPayload } = await registerUser({ password: 'pass12' });

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: userPayload.email, password: 'WrongPassword!' });
    assert.equal(badLogin.status, 401);

    const goodLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: `  ${userPayload.email.toUpperCase()}  `, password: userPayload.password });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.body.data.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${goodLogin.body.data.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, userPayload.email.toLowerCase());

    const noAuth = await request(app).get('/api/tasks');
    assert.equal(noAuth.status, 401);

    const badToken = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer not.a.valid.token');
    assert.equal(badToken.status, 401);
  });
});

describe('Categories, Tasks CRUD, Relationships & Isolation', () => {
  it('enforces user isolation across categories and tasks and clears category references on delete', async () => {
    const { res: userARes } = await registerUser({ name: 'User A', email: 'usera@example.com' });
    const { res: userBRes } = await registerUser({ name: 'User B', email: 'userb@example.com' });

    const tokenA = userARes.body.data.token;
    const tokenB = userBRes.body.data.token;

    const createCatRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Launch', color: '#2563eb' });
    assert.equal(createCatRes.status, 201);
    const catId = createCatRes.body.data.category.id;

    // Duplicate category for same user fails (case-insensitive)
    const dupCatRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'launch' });
    assert.equal(dupCatRes.status, 409);

    // User B cannot attach User A's category to User B's task
    const crossCatTask = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Cross user attempt', category: catId });
    assert.equal(crossCatTask.status, 400);
    assert.equal(crossCatTask.body.error.code, 'INVALID_CATEGORY');

    // User A creates task linked to category
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Ship v1 API',
        priority: 'high',
        category: catId,
        steps: [{ text: 'Write tests', completed: true }],
      });
    assert.equal(taskRes.status, 201);
    const taskId = taskRes.body.data.task.id;
    assert.equal(taskRes.body.data.task.category.name, 'Launch');

    // User B cannot view, update, or delete User A's task
    const bGet = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bGet.status, 404);

    const bPatch = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'completed' });
    assert.equal(bPatch.status, 404);

    // Deleting User A's category detaches task cleanly
    const delCat = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delCat.status, 200);

    const fetchedAfterCatDelete = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(fetchedAfterCatDelete.status, 200);
    assert.equal(fetchedAfterCatDelete.body.data.task.category, null);
  });

  it('supports search, filtering, priority/deadline sorting, status timestamps, and statistics', async () => {
    const { res: authRes } = await registerUser({ email: 'planner@example.com' });
    const token = authRes.body.data.token;

    const catsRes = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${token}`);
    const workCat = catsRes.body.data.categories.find((c) => c.name === 'Work');

    const yesterday = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10);

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Low priority cleanup',
        priority: 'low',
        status: 'todo',
      });

    const urgentRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Fix billing outage',
        description: 'Investigate webhook timeout',
        priority: 'urgent',
        status: 'in_progress',
        dueDate: yesterday,
        category: workCat.id,
        aiAssisted: true,
        steps: [
          { text: 'Check logs', completed: true },
          { text: 'Patch handler', completed: false },
        ],
      });
    assert.equal(urgentRes.status, 201);

    const completedRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Prepare sprint demo',
        priority: 'high',
        status: 'completed',
        dueDate: tomorrow,
        category: workCat.id,
      });
    assert.equal(completedRes.status, 201);
    assert.ok(completedRes.body.data.task.completedAt);

    // Priority sort descending: urgent -> high -> low
    const sortedByPriority = await request(app)
      .get('/api/tasks?sortBy=priority&sortOrder=desc')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(sortedByPriority.status, 200);
    assert.deepEqual(
      sortedByPriority.body.data.tasks.map((t) => t.priority),
      ['urgent', 'high', 'low']
    );

    // Search + overdue filter
    const overdueSearch = await request(app)
      .get('/api/tasks?search=webhook&overdue=true')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(overdueSearch.status, 200);
    assert.equal(overdueSearch.body.data.tasks.length, 1);
    assert.equal(overdueSearch.body.data.tasks[0].title, 'Fix billing outage');

    // Stats endpoint
    const statsRes = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.summary.total, 3);
    assert.equal(statsRes.body.data.summary.completed, 1);
    assert.equal(statsRes.body.data.summary.inProgress, 1);
    assert.equal(statsRes.body.data.summary.todo, 1);
    assert.equal(statsRes.body.data.summary.overdue, 1);
    assert.equal(statsRes.body.data.summary.totalSteps, 2);
    assert.equal(statsRes.body.data.summary.completedSteps, 1);
    assert.equal(statsRes.body.data.summary.completionRate, 33);

    // Delete task
    const delRes = await request(app)
      .delete(`/api/tasks/${urgentRes.body.data.task.id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.status, 200);

    // Invalid ID returns 400 validation error
    const badIdRes = await request(app)
      .get('/api/tasks/not-an-object-id')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badIdRes.status, 400);
  });
});

describe('AI Integration & Error Handling', () => {
  it('generates descriptions, task step breakdowns, and daily focus briefs using Mock AI', async () => {
    const { res: authRes } = await registerUser({ email: 'aiuser@example.com' });
    const token = authRes.body.data.token;

    const catsRes = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${token}`);
    const healthCat = catsRes.body.data.categories.find((c) => c.name === 'Health');

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Launch authentication API', priority: 'urgent', status: 'todo' });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Morning run', priority: 'low', status: 'todo', category: healthCat.id });

    const descRes = await request(app)
      .post('/api/ai/generate-description')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Urgent: fix React task dashboard', categoryName: 'Work' });
    assert.equal(descRes.status, 200);
    assert.equal(descRes.body.data.mode, 'mock');
    assert.equal(descRes.body.data.suggestedPriority, 'urgent');
    assert.ok(descRes.body.data.description.length > 20);

    const javaRes = await request(app)
      .post('/api/ai/breakdown')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'java',
        description: 'Gather any files, links, or prerequisites',
        maxSteps: 5,
      });
    assert.equal(javaRes.status, 200);
    assert.equal(javaRes.body.data.steps.length, 5);
    assert.doesNotMatch(javaRes.body.data.steps[0].text, /visual goals|user flow/i);
    assert.match(javaRes.body.data.steps[0].text, /fundamentals.*java/i);

    const groceryRes = await request(app)
      .post('/api/ai/breakdown')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Buy groceries for dinner',
        description: 'Check prices or delivery timing before ordering',
        maxSteps: 4,
      });
    assert.equal(groceryRes.status, 200);
    assert.equal(groceryRes.body.data.steps.length, 4);
    assert.equal(groceryRes.body.data.steps[0].completed, false);
    assert.match(groceryRes.body.data.steps[0].text, /List exact items.*Buy groceries/i);

    const briefRes = await request(app)
      .post('/api/ai/daily-brief')
      .set('Authorization', `Bearer ${token}`)
      .send({ focusArea: 'Health' });
    assert.equal(briefRes.status, 200);
    assert.ok(briefRes.body.data.headline);
    assert.equal(briefRes.body.data.recommendedTasks[0].title, 'Morning run');
    assert.match(briefRes.body.data.recommendedTasks[0].reason, /Health/i);

    const invalidAiRes = await request(app)
      .post('/api/ai/breakdown')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'a' });
    assert.equal(invalidAiRes.status, 400);
  });

  it('surfaces upstream AI provider HTTP failures cleanly without crashing', async () => {
    const liveConfig = {
      ...testConfig,
      ai: {
        provider: 'openai',
        apiKey: 'mock-test-external-key',
        model: 'gpt-4o-mini',
        baseUrl: 'https://example.invalid/v1',
        timeoutMs: 3000,
      },
    };
    const liveApp = createApp(liveConfig);

    const regRes = await request(liveApp).post('/api/auth/register').send({
      name: 'Live AI Tester',
      email: 'liveai@example.com',
      password: 'Password123!',
    });
    const token = regRes.body.data.token;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response('Rate limit exceeded', { status: 429, statusText: 'Too Many Requests' });

    try {
      const res = await request(liveApp)
        .post('/api/ai/breakdown')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Test upstream failure handling' });
      assert.equal(res.status, 502);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'AI_PROVIDER_ERROR');
      assert.match(res.body.error.message, /429/);

      // Also verify object-shaped LLM step arrays extract text rather than "[object Object]"
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    summary: 'Steps ready',
                    steps: [{ text: 'First step' }, { step: 'Second step' }],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );

      const objStepsRes = await request(liveApp)
        .post('/api/ai/breakdown')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Test object step extraction' });
      assert.equal(objStepsRes.status, 200);
      assert.deepEqual(
        objStepsRes.body.data.steps.map((s) => s.text),
        ['First step', 'Second step']
      );

      // Also verify Gemini key auto-detection in loadEnv when AI_PROVIDER=mock
      const prevEnv = {
        JWT_SECRET: process.env.JWT_SECRET,
        AI_PROVIDER: process.env.AI_PROVIDER,
        AI_API_KEY: process.env.AI_API_KEY,
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      };
      try {
        process.env.JWT_SECRET = testConfig.jwtSecret;
        process.env.AI_PROVIDER = 'mock';
        process.env.AI_API_KEY = 'AIzaSyFakeTestGeminiKeyValue';
        delete process.env.GEMINI_API_KEY;
        const loaded = loadEnv();
        assert.equal(loaded.ai.provider, 'gemini');
        assert.equal(loaded.ai.apiKey, 'AIzaSyFakeTestGeminiKeyValue');

        const prevNodeEnv = process.env.NODE_ENV;
        const prevRender = process.env.RENDER;
        const prevFallback = process.env.ALLOW_MEMORY_DB_FALLBACK;
        const prevMongo = process.env.MONGODB_URI;
        try {
          delete process.env.NODE_ENV;
          process.env.RENDER = 'true';
          process.env.ALLOW_MEMORY_DB_FALLBACK = 'true';
          process.env.MONGODB_URI = 'mongodb+srv://u:p@cluster0.test.mongodb.net/dayframe';
          const renderEnv = loadEnv();
          assert.equal(renderEnv.nodeEnv, 'production');
          assert.equal(renderEnv.allowMemoryFallback, false);
        } finally {
          const restoreEnv = (key, val) => {
            if (val === undefined) delete process.env[key];
            else process.env[key] = val;
          };
          restoreEnv('NODE_ENV', prevNodeEnv);
          restoreEnv('RENDER', prevRender);
          restoreEnv('ALLOW_MEMORY_DB_FALLBACK', prevFallback);
          restoreEnv('MONGODB_URI', prevMongo);
        }
      } finally {
        process.env.JWT_SECRET = prevEnv.JWT_SECRET;
        process.env.AI_PROVIDER = prevEnv.AI_PROVIDER;
        process.env.AI_API_KEY = prevEnv.AI_API_KEY;
        process.env.GEMINI_API_KEY = prevEnv.GEMINI_API_KEY;
      }

      // Verify single-server static frontend serving + API 404 isolation
      const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'dayframe-dist-'));
      fs.writeFileSync(
        path.join(tmpDist, 'index.html'),
        '<!doctype html><html><body>Dayframe SPA</body></html>'
      );
      try {
        const singleServerApp = createApp({
          ...testConfig,
          serveFrontend: true,
          frontendDistPath: tmpDist,
        });
        const spaRes = await request(singleServerApp).get('/dashboard');
        assert.equal(spaRes.status, 200);
        assert.match(spaRes.text, /Dayframe SPA/);

        const apiMissingRes = await request(singleServerApp).get('/api/does-not-exist');
        assert.equal(apiMissingRes.status, 404);
        assert.equal(apiMissingRes.body.error.code, 'ROUTE_NOT_FOUND');

        assert.equal(defaultFrontendDist.endsWith(path.join('frontend', 'dist')), true);
      } finally {
        fs.rmSync(tmpDist, { recursive: true, force: true });
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
