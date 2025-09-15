export abstract class Logger {
  abstract addContext(key: string, value: string | number): void

  abstract debug(msg: string, args?: any): void

  abstract error(msg: string, error?: any): void

  abstract fatal(msg: string, error: any): void

  abstract info(msg: string, args?: any): void

  abstract trace(msg: string, args?: any): void

  abstract warn(msg: string, args?: any): void
}

export type LoggerInput = {
  appName: string
  appVersion: string
  transports: {
    stdout: Stdout
  }
}

export type Logstash = {
  severity: Severity
  type: 'tcp'
  host: string
  port: number
}

export enum Severity {
  trace = 'trace',
  debug = 'debug',
  info = 'info',
  warn = 'warn',
  error = 'error',
  fatal = 'fatal',
  silent = 'silent'
}

export type Stdout = {
  severity: Severity
}
