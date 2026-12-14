import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Request, Response } from 'express';
import { z } from 'zod';
import * as core from './core.ts';

const filament = z.object({
  material: z.string().default('PLA Basic').describe('Bambu Lab filament type, e.g. PLA Basic, PLA Matte, PETG HF'),
  color: z.string().describe('Bambu Lab colour name for that type, e.g. Red, Jade White'),
});

const text = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });
const wrap = async (fn: () => unknown | Promise<unknown>) => {
  try {
    return text(await fn());
  } catch (e) {
    return { ...text({ error: (e as Error).message }), isError: true };
  }
};

function build() {
  const server = new McpServer({ name: 'print-queue', version: '1.0.0' });
  server.registerTool(
    'add_print',
    {
      description: 'Add a MakerWorld model variant to the 3D print queue (one job per plate). Returns the new jobs and schedule.',
      inputSchema: { url: z.string().describe('MakerWorld link, ideally with #profileId-…'), filaments: z.array(filament).min(1) },
    },
    ({ url, filaments }) => wrap(() => core.addJob({ url, filaments })),
  );
  server.registerTool(
    'get_queue',
    { description: 'Current print and the scheduled queue with planned start/end times and filament swaps.', inputSchema: {} },
    () => wrap(core.getSchedule),
  );
  server.registerTool(
    'next_print',
    { description: 'The job to start next, when, and the filament swaps to do first.', inputSchema: {} },
    () => wrap(core.nextPrint),
  );
  server.registerTool(
    'set_status',
    {
      description: 'Mark a job as printing (started), done, cancelled, or back to queued.',
      inputSchema: { id: z.number().int(), status: z.enum(['queued', 'printing', 'done', 'cancelled']) },
    },
    ({ id, status }) => wrap(() => core.setJobStatus(id, status)),
  );
  server.registerTool(
    'remove_print',
    { description: 'Remove a job from the queue.', inputSchema: { id: z.number().int() } },
    ({ id }) => wrap(() => core.removeJob(id)),
  );
  return server;
}

/** Stateless streamable HTTP: a fresh server + transport per request. */
export async function handleMcp(req: Request, res: Response) {
  const server = build();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
