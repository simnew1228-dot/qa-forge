// Type declarations for the QA Forge test runner globals (Jest-compatible subset).
declare function describe(name: string, fn: () => void): void;
declare function test(name: string, fn: (...args: any[]) => any): void;
declare function it(name: string, fn: (...args: any[]) => any): void;
declare function beforeEach(fn: (...args: any[]) => any): void;
declare function afterEach(fn: (...args: any[]) => any): void;
declare function beforeAll(fn: (...args: any[]) => any): void;
declare function afterAll(fn: (...args: any[]) => any): void;
declare function expect(actual: any, message?: string): any;
declare function setTimeout(cb: (...args: any[]) => void, ms?: number): any;
declare function clearTimeout(id: any): void;
declare const console: {
  log(...args: any[]): void;
  error(...args: any[]): void;
  warn(...args: any[]): void;
  info(...args: any[]): void;
  table(...args: any[]): void;
};
