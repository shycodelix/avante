import { spawn } from "node:child_process";

export function runProcess(command, args, options = {}) {
  const startedAt = Date.now();
  const maxBytes = options.maxBytes ?? 65_536;

  return new Promise((resolve) => {
    let stdout = Buffer.alloc(0);
    let stderr = Buffer.alloc(0);
    let timedOut = false;
    let settled = false;
    let child;
    let timer = null;

    const append = (current, chunk) => {
      const next = Buffer.concat([current, chunk]);
      return next.length <= maxBytes ? next : next.subarray(next.length - maxBytes);
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({
        ...result,
        stdout: stdout.toString("utf8"),
        stderr: stderr.toString("utf8"),
        timedOut,
        durationMs: Date.now() - startedAt
      });
    };

    try {
      child = spawn(command, args, {
        cwd: options.cwd,
        env: options.env ?? process.env,
        shell: false,
        stdio: ["ignore", "pipe", "pipe"]
      });
    } catch (error) {
      finish({ exitCode: null, signal: null, error: error.message });
      return;
    }

    child.stdout.on("data", (chunk) => { stdout = append(stdout, chunk); });
    child.stderr.on("data", (chunk) => { stderr = append(stderr, chunk); });
    child.on("error", (error) => finish({ exitCode: null, signal: null, error: error.message }));
    // `close` fires after stdout/stderr have drained; `exit` can race the final
    // output chunks and produce incomplete audit logs.
    child.on("close", (exitCode, signal) => finish({ exitCode, signal, error: null }));

    timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 2_000).unref();
    }, options.timeoutMs ?? 600_000);
    timer.unref();
  });
}
