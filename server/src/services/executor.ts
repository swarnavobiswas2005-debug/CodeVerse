import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { config } from '../config.js';
import { LANGUAGES, type LanguageId } from './languages.js';

export type ExecutionBackend = 'docker' | 'piston' | 'judge0' | 'unavailable';

export interface ExecutionRequest {
  code: string;
  language: LanguageId;
  stdin?: string;
}

export interface ExecutionResult {
  success: boolean;
  status: 'ok' | 'compile_error' | 'runtime_error' | 'timeout' | 'sandbox_unavailable' | 'error';
  backend: ExecutionBackend;
  stdout: string;
  stderr: string;
  compileOutput?: string;
  exitCode: number | null;
  executionTimeMs: number | null;
  message?: string;
}

let cachedDockerAvailable: boolean | null = null;

async function checkDockerAvailable(): Promise<boolean> {
  if (cachedDockerAvailable !== null) return cachedDockerAvailable;
  return new Promise((resolve) => {
    try {
      const proc = spawn('docker', ['info', '--format', '{{.ServerVersion}}'], {
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const timer = setTimeout(() => {
        proc.kill();
        cachedDockerAvailable = false;
        resolve(false);
      }, 2500);
      proc.on('error', () => {
        clearTimeout(timer);
        cachedDockerAvailable = false;
        resolve(false);
      });
      proc.on('close', (code) => {
        clearTimeout(timer);
        cachedDockerAvailable = code === 0;
        resolve(cachedDockerAvailable);
      });
    } catch {
      cachedDockerAvailable = false;
      resolve(false);
    }
  });
}

export async function getActiveExecutionBackend(): Promise<{
  backend: ExecutionBackend;
  reason?: string;
}> {
  const mode = config.execution.mode;

  if (mode === 'disabled') {
    return { backend: 'unavailable', reason: 'Code execution is disabled by configuration (EXECUTION_MODE=disabled).' };
  }

  if (mode === 'docker') {
    const ok = await checkDockerAvailable();
    return ok
      ? { backend: 'docker' }
      : { backend: 'unavailable', reason: 'Docker daemon is not available or not running on the server.' };
  }

  if (mode === 'piston') {
    return config.execution.pistonApiUrl
      ? { backend: 'piston' }
      : { backend: 'unavailable', reason: 'PISTON_API_URL is not configured.' };
  }

  if (mode === 'judge0') {
    return config.execution.judge0ApiUrl
      ? { backend: 'judge0' }
      : { backend: 'unavailable', reason: 'JUDGE0_API_URL is not configured.' };
  }

  // auto mode: prefer Docker -> Piston -> Judge0 -> unavailable (NEVER execute unsandboxed on host)
  if (await checkDockerAvailable()) return { backend: 'docker' };
  if (config.execution.pistonApiUrl) return { backend: 'piston' };
  if (config.execution.judge0ApiUrl) return { backend: 'judge0' };

  return {
    backend: 'unavailable',
    reason:
      'No isolated sandbox is configured. For security, CodeVerse never runs untrusted code directly on the host server. Install/start Docker, or set PISTON_API_URL / JUDGE0_API_URL in .env.',
  };
}

/**
 * Executes code inside an isolated ephemeral Docker container:
 * - --network=none (no outbound/inbound network)
 * - --memory limit + swap disabled
 * - --cpus limit
 * - --pids-limit=64 (fork-bomb protection)
 * - --cap-drop=ALL & --security-opt=no-new-privileges
 * - --read-only rootfs with small tmpfs /tmp
 * - Hard wall-clock timeout
 */
async function executeInDocker(req: ExecutionRequest): Promise<ExecutionResult> {
  const lang = LANGUAGES[req.language];
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeverse-'));
  const filePath = path.join(tempDir, lang.defaultFileName);

  try {
    await fs.writeFile(filePath, req.code, 'utf8');

    const shellScript = lang.buildCommand
      ? `cp /src/${lang.defaultFileName} /tmp/${lang.defaultFileName} && cd /tmp && ${lang.buildCommand} && ${lang.runCommand}`
      : `cp /src/${lang.defaultFileName} /tmp/${lang.defaultFileName} && cd /tmp && ${lang.runCommand}`;

    const args = [
      'run',
      '--rm',
      '-i',
      '--network=none',
      `--memory=${config.execution.memoryMb}m`,
      `--memory-swap=${config.execution.memoryMb}m`,
      `--cpus=${config.execution.cpuLimit}`,
      '--pids-limit=64',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--read-only',
      '--tmpfs',
      '/tmp:rw,exec,nosuid,nodev,size=64m',
      '-v',
      `${tempDir}:/src:ro`,
      lang.dockerImage,
      'sh',
      '-c',
      shellScript,
    ];

    const start = Date.now();

    return await new Promise<ExecutionResult>((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      const MAX_BYTES = 64 * 1024;

      const proc = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });

      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill('SIGKILL');
      }, config.execution.timeoutMs);

      proc.stdout.on('data', (chunk: Buffer) => {
        if (stdout.length < MAX_BYTES) stdout += chunk.toString('utf8');
      });
      proc.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < MAX_BYTES) stderr += chunk.toString('utf8');
      });

      if (req.stdin) {
        proc.stdin.write(req.stdin);
      }
      proc.stdin.end();

      proc.on('error', (err) => {
        clearTimeout(timer);
        resolve({
          success: false,
          status: 'error',
          backend: 'docker',
          stdout,
          stderr: err.message,
          exitCode: null,
          executionTimeMs: Date.now() - start,
          message: 'Failed to launch Docker container.',
        });
      });

      proc.on('close', (code) => {
        clearTimeout(timer);
        const elapsed = Date.now() - start;
        if (timedOut) {
          resolve({
            success: false,
            status: 'timeout',
            backend: 'docker',
            stdout,
            stderr: `Execution timed out after ${config.execution.timeoutMs}ms.`,
            exitCode: code,
            executionTimeMs: elapsed,
          });
          return;
        }
        const ok = code === 0;
        const isCompileError = !ok && lang.isCompiled && /error:|SyntaxError|cannot find symbol|undefined reference/i.test(stderr);
        resolve({
          success: ok,
          status: ok ? 'ok' : isCompileError ? 'compile_error' : 'runtime_error',
          backend: 'docker',
          stdout,
          stderr,
          compileOutput: isCompileError ? stderr : undefined,
          exitCode: code,
          executionTimeMs: elapsed,
        });
      });
    });
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function executeWithPiston(req: ExecutionRequest): Promise<ExecutionResult> {
  const lang = LANGUAGES[req.language];
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.execution.pistonApiKey) {
    headers['Authorization'] = `Bearer ${config.execution.pistonApiKey}`;
  }

  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.execution.timeoutMs + 8000);

    const res = await fetch(`${config.execution.pistonApiUrl}/execute`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        language: lang.pistonLanguage,
        version: '*',
        files: [{ name: lang.defaultFileName, content: req.code }],
        stdin: req.stdin || '',
        run_timeout: config.execution.timeoutMs,
        compile_timeout: 10000,
        run_memory_limit: config.execution.memoryMb * 1024 * 1024,
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      const txt = await res.text();
      return {
        success: false,
        status: 'error',
        backend: 'piston',
        stdout: '',
        stderr: txt.slice(0, 1000),
        exitCode: null,
        executionTimeMs: Date.now() - start,
        message: `Piston sandbox returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as {
      compile?: { stdout?: string; stderr?: string; code?: number; signal?: string };
      run?: { stdout?: string; stderr?: string; code?: number; signal?: string };
      message?: string;
    };

    if (data.compile && data.compile.code !== 0) {
      return {
        success: false,
        status: 'compile_error',
        backend: 'piston',
        stdout: data.compile.stdout || '',
        stderr: data.compile.stderr || data.message || 'Compilation failed.',
        compileOutput: data.compile.stderr || data.compile.stdout || '',
        exitCode: data.compile.code ?? 1,
        executionTimeMs: Date.now() - start,
      };
    }

    const run = data.run || {};
    const timedOut = run.signal === 'SIGKILL';
    const ok = run.code === 0 && !timedOut;
    return {
      success: ok,
      status: timedOut ? 'timeout' : ok ? 'ok' : 'runtime_error',
      backend: 'piston',
      stdout: run.stdout || '',
      stderr: run.stderr || (timedOut ? `Timed out after ${config.execution.timeoutMs}ms.` : ''),
      exitCode: run.code ?? null,
      executionTimeMs: Date.now() - start,
    };
  } catch (err) {
    return {
      success: false,
      status: 'error',
      backend: 'piston',
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Failed to reach Piston sandbox.',
      exitCode: null,
      executionTimeMs: Date.now() - start,
    };
  }
}

async function executeWithJudge0(req: ExecutionRequest): Promise<ExecutionResult> {
  const lang = LANGUAGES[req.language];
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.execution.judge0ApiKey) {
    headers['X-RapidAPI-Key'] = config.execution.judge0ApiKey;
  }
  if (config.execution.judge0ApiHost) {
    headers['X-RapidAPI-Host'] = config.execution.judge0ApiHost;
  }

  const start = Date.now();
  try {
    const res = await fetch(`${config.execution.judge0ApiUrl}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: req.code,
        language_id: lang.judge0Id,
        stdin: req.stdin || '',
        cpu_time_limit: Math.max(1, config.execution.timeoutMs / 1000),
        memory_limit: config.execution.memoryMb * 1024,
      }),
    });

    if (!res.ok) {
      return {
        success: false,
        status: 'error',
        backend: 'judge0',
        stdout: '',
        stderr: await res.text(),
        exitCode: null,
        executionTimeMs: Date.now() - start,
        message: `Judge0 sandbox returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      time?: string | null;
      status?: { id: number; description: string };
    };

    const statusId = data.status?.id ?? 0;
    const isOk = statusId === 3;
    const isCompile = statusId === 6;
    const isTimeout = statusId === 5;

    return {
      success: isOk,
      status: isOk ? 'ok' : isCompile ? 'compile_error' : isTimeout ? 'timeout' : 'runtime_error',
      backend: 'judge0',
      stdout: data.stdout || '',
      stderr: data.stderr || data.compile_output || (!isOk ? data.status?.description || '' : ''),
      compileOutput: data.compile_output || undefined,
      exitCode: isOk ? 0 : 1,
      executionTimeMs: data.time ? Math.round(Number(data.time) * 1000) : Date.now() - start,
    };
  } catch (err) {
    return {
      success: false,
      status: 'error',
      backend: 'judge0',
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Failed to reach Judge0 sandbox.',
      exitCode: null,
      executionTimeMs: Date.now() - start,
    };
  }
}

export async function executeCode(req: ExecutionRequest): Promise<ExecutionResult> {
  const { backend, reason } = await getActiveExecutionBackend();

  if (backend === 'unavailable') {
    return {
      success: false,
      status: 'sandbox_unavailable',
      backend: 'unavailable',
      stdout: '',
      stderr: '',
      exitCode: null,
      executionTimeMs: null,
      message: reason || 'Isolated code execution sandbox is unavailable.',
    };
  }

  if (backend === 'docker') return executeInDocker(req);
  if (backend === 'piston') return executeWithPiston(req);
  return executeWithJudge0(req);
}
