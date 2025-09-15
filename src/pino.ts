import { Logger, LoggerInput } from "./logger.abstract";
import pino, { Logger as PinoLogger, TransportSingleOptions } from "pino";

type LogLevel =
  | "trace"
  | "debug"
  | "info"
  | "warn"
  | "error"
  | "fatal"
  | "silent";

export class Pino extends Logger {
  static instance: Logger | null = null;

  private context: Record<string, unknown> = {};
  private logger: PinoLogger;

  private constructor(input: LoggerInput) {
    super();

    const { appName, appVersion } = input;
    const stdoutLevel =
      (input.transports?.stdout?.severity as LogLevel) || "info";
    const globalLevel = stdoutLevel;

    // Opções comuns (estrutura JSON + campos fixos)
    const baseOptions: pino.LoggerOptions = {
      level: globalLevel,
      base: { appName, appVersion, organization: "Midway" },
      // Adiciona o label da severidade (info, error, etc.) como "severity"
      mixin(_context, level) {
        // pino v8+: this.levels.labels está em this (logger)
        // Para evitar referência circular aqui, usamos o label do próprio Pino em runtime
        // O Pino injeta "level" numérico; o mixin recebe "level" como number
        // Vamos mapear nós mesmos:
        const labels = ["trace", "debug", "info", "warn", "error", "fatal"];
        const idx = typeof level === "number" ? level : 2;
        const sev = labels[idx] ?? "info";
        return { severity: sev };
      },
    };

    const isLocal = process.env.NODE_ENV === "local";

    try {
      if (isLocal) {
        // DEV: saída “legível” só no ambiente local (não use em prod)
        const prettyTransport: TransportSingleOptions = {
          target: "pino-pretty",
          options: {
            colorize: true,
            singleLine: true,
            translateTime: "SYS:standard",
          },
        };
        const transport = pino.transport(prettyTransport);
        this.logger = pino(baseOptions, transport);
      } else {
        // PROD: JSON “liso” e 1 evento por linha, com newline e não-bloqueante
        const destination = pino.destination({ fd: 1, sync: false });
        this.logger = pino(baseOptions, destination);
      }
    } catch (err) {
      // Fallback: ainda assim escreva em stdout JSON
      // (útil se pino-pretty não estiver instalado no local)
      // eslint-disable-next-line no-console
      console.warn("[cockpit-logger-lib] Falling back to stdout:", err);
      const destination = pino.destination({ fd: 1, sync: false });
      this.logger = pino(baseOptions, destination);
    }
  }

  private getChild() {
    return this.logger.child(this.context);
  }

  addContext(key: string, value: string | number): void {
    this.context[key] = value;
  }

  debug(msg: string, args?: Record<string, unknown>): void {
    try {
      this.getChild().debug({ msg, ...(args ?? {}) });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.debug({
        msg,
        ...(args ?? {}),
        _loggerError: (err as Error)?.message,
      });
    }
  }

  info(msg: string, args?: Record<string, unknown>): void {
    try {
      this.getChild().info({ msg, ...(args ?? {}) });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.info({
        msg,
        ...(args ?? {}),
        _loggerError: (err as Error)?.message,
      });
    }
  }

  warn(msg: string, args?: Record<string, unknown>): void {
    try {
      this.getChild().warn({ msg, ...(args ?? {}) });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn({
        msg,
        ...(args ?? {}),
        _loggerError: (err as Error)?.message,
      });
    }
  }

  trace(msg: string, args?: Record<string, unknown>): void {
    try {
      this.getChild().trace({ msg, ...(args ?? {}) });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.trace({
        msg,
        ...(args ?? {}),
        _loggerError: (err as Error)?.message,
      });
    }
  }

  error(msg: string, error?: unknown): void {
    try {
      this.getChild().error(error, msg);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(msg, error);
    }
  }

  fatal(msg: string, error: unknown): void {
    try {
      this.getChild().fatal(error, msg);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(msg, error);
    }
  }

  static create(input: LoggerInput) {
    try {
      if (Pino.instance) return Pino.instance;
      Pino.instance = new Pino(input);
      return Pino.instance;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        "[cockpit-logger-lib] Failed to create logger instance:",
        err
      );
      return null;
    }
  }
}
