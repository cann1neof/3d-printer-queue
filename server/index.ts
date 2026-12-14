import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import * as core from './core.ts';
import { COVERS_DIR } from './db.ts';
import { handleMcp } from './mcp.ts';

const PORT = Number(process.env.API_PORT ?? 4717);
const app = express();
app.use(express.json());
app.use('/covers', express.static(COVERS_DIR, { maxAge: '30d' }));

const id = (req: Request) => Number(req.params.id);

app.post('/api/preview', async (req, res) => res.json(await core.preview(String(req.body?.url ?? ''))));
app.post('/api/jobs', async (req, res) => res.status(201).json(await core.addJob(req.body ?? {})));
app.get('/api/queue', (_req, res) => res.json(core.getSchedule()));
app.get('/api/next', (_req, res) => res.json(core.nextPrint()));
app.post('/api/jobs/:id/status', (req, res) => res.json(core.setJobStatus(id(req), req.body?.status)));
app.patch('/api/jobs/:id', (req, res) => res.json(core.editJob(id(req), req.body ?? {})));
app.delete('/api/jobs/:id', (req, res) => res.json(core.removeJob(id(req))));
app.get('/api/jobs/:id/open', (req, res) => {
  const target = core.openLink(id(req));
  if (!/^https?:\/\//i.test(target)) throw new core.HttpError(404, 'This job has no link.');
  res.redirect(302, target);
});
app.get('/api/settings', (_req, res) => res.json(core.publicSettings()));
app.put('/api/settings', (req, res) => res.json(core.updateSettings(req.body ?? {})));

app.post('/mcp', handleMcp);
app.all('/mcp', (_req, res) =>
  res.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null }),
);

// Built frontend (after `npm run build`).
const dist = path.resolve(import.meta.dirname, '..', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|mcp|covers).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = err instanceof core.HttpError ? err.status : (err?.status ?? 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err?.message ?? 'Server error' });
});

// Localhost only: this is a personal tool with no login.
app.listen(PORT, '127.0.0.1', () => console.log(`print-queue API on http://127.0.0.1:${PORT}`));
