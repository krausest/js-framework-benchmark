export interface JsonResultData {
  min: number;
  max: number;
  mean: number;
  stddev: number;
  median: number;
  values: Array<number>;
}

export interface JsonResultMap {
  [key: string]: JsonResultData;
}
export interface JsonResult {
  framework: string;
  keyed: boolean;
  benchmark: string;
  type: string;
  values: JsonResultMap;
}

export type BenchmarkStatus = "OK" | "TEST_FAILED" | "TECHNICAL_ERROR";

export interface ErrorAndWarning<T> {
  error?: string;
  warnings?: string[];
  result?: T[];
}

export interface BenchmarkOptions {
  host: string;
  port: number;
  headless?: boolean;
  chromeBinaryPath?: string;
  remoteDebuggingPort: number;
  chromePort: number;
  batchSize: number;
  browser: string;
  numIterationsForCPUBenchmarks: number;
  numIterationsForMemBenchmarks: number;
  numIterationsForStartupBenchmark: number;
  numIterationsForSizeBenchmark: number;

  allowThrottling: boolean;
  resultsDirectory: string;
  tracesDirectory: string;
  puppeteerSleep?: number;
}

/*
  RESULTS_DIRECTORY: "results",
  TRACES_DIRECTORY: "traces",
  BROWSER: "chrome",
  HOST: 'localhost',
*/

export function getPort(): number {
  const envPort = Number(process.env.PORT);
  return Number.isInteger(envPort) && envPort > 0 ? envPort : 8080;
}

export enum BenchmarkRunner {
  PUPPETEER = "puppeteer",
  PLAYWRIGHT = "playwright",
  WEBDRIVER_CDP = "webdrivercdp",
  WEBDRIVER_AFTERFRAME = "webdriver-afterframe",
}

export let config = {
  NUM_ITERATIONS_FOR_BENCHMARK_CPU: 15,
  NUM_ITERATIONS_FOR_BENCHMARK_CPU_DROP_SLOWEST_COUNT: 0, // drop the # of slowest results
  NUM_ITERATIONS_FOR_BENCHMARK_MEM: 1,
  NUM_ITERATIONS_FOR_BENCHMARK_STARTUP: 1,
  NUM_ITERATIONS_FOR_BENCHMARK_SIZE: 1,
  TIMEOUT: 60 * 1000,
  LOG_PROGRESS: true,
  LOG_DETAILS: false,
  LOG_DEBUG: false,
  LOG_TIMELINE: false,
  EXIT_ON_ERROR: false, // set from command line
  STARTUP_DURATION_FROM_EVENTLOG: true,
  STARTUP_SLEEP_DURATION: 1000,
  WRITE_RESULTS: true,
  ALLOW_BATCHING: true,
  BENCHMARK_RUNNER: BenchmarkRunner.PUPPETEER,
  PUPPETEER_WAIT_MS: 0,
};
export type Config = typeof config;

export interface FrameworkData {
  name: string;
  fullNameWithKeyedAndVersion: string;
  uri: string;
  keyed: boolean;
  useShadowRoot: boolean;
  useRowShadowRoot: boolean;
  shadowRootName: string | undefined;
  buttonsInShadowRoot: boolean;
  startLogicEventName: string;
  issues: number[];
  language: string;
  frameworkHomeURL: string;
}

type KeyedType = "keyed" | "non-keyed";

export interface FrameworkInformation {
  type: KeyedType;
  directory: string;
  issues: string[];
  customURL?: string;
  useShadowRoot?: boolean;
  useRowShadowRoot?: boolean;
  shadowRootName?: string;
  buttonsInShadowRoot?: boolean;
  versions?: { [key: string]: string };
  frameworkVersionString: string;
  language: string;
  frameworkHomeURL: string;
  startLogicEventName: string;
}

export interface MatchPredicate {
  (frameworkDirectory: string): boolean;
}

const matchAll: MatchPredicate = () => true;

async function fetchFrameworks(url: string) {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Fetch error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.log(error);
    throw new Error(error as string);
  }
}

export async function initializeFrameworks(
  benchmarkOptions: BenchmarkOptions,
  matchPredicate: MatchPredicate = matchAll
): Promise<FrameworkData[]> {
  let lsResult;
  const lsUrl = `http://${benchmarkOptions.host}:${benchmarkOptions.port}/ls`;

  try {
    lsResult = await fetchFrameworks(lsUrl);
  } catch (error) {
    throw new Error(error as string);
  }

  let frameworks: FrameworkData[] = [];
  for (let ls of lsResult) {
    let frameworkVersionInformation: FrameworkInformation = ls;
    let fullName = frameworkVersionInformation.type + "/" + frameworkVersionInformation.directory;
    if (matchPredicate(fullName)) {
      frameworks.push({
        name: frameworkVersionInformation.directory,
        fullNameWithKeyedAndVersion: frameworkVersionInformation.frameworkVersionString,
        uri:
          "frameworks/" +
          fullName +
          (frameworkVersionInformation.customURL ? frameworkVersionInformation.customURL : ""),
        keyed: frameworkVersionInformation.type === "keyed",
        useShadowRoot: !!frameworkVersionInformation.useShadowRoot,
        useRowShadowRoot: !!frameworkVersionInformation.useRowShadowRoot,
        shadowRootName: frameworkVersionInformation.shadowRootName,
        buttonsInShadowRoot: !!frameworkVersionInformation.buttonsInShadowRoot,
        issues: (frameworkVersionInformation.issues ?? []).map(Number),
        language: frameworkVersionInformation.language ?? "",
        frameworkHomeURL: frameworkVersionInformation.frameworkHomeURL ?? "",
        startLogicEventName: frameworkVersionInformation.startLogicEventName
      });
    }
  }
  if (config.LOG_DETAILS) {
    console.log("All available frameworks: ");
    console.log(frameworks.map((fd) => fd.fullNameWithKeyedAndVersion));
  }
  return frameworks;
}

/**
 * Fails if a framework requested on the command line is unknown to the server.
 * Otherwise a typo or a missing package-lock.json would result in a successful run that checked nothing.
 */
export function checkAllFrameworksFound(requested: string[], found: FrameworkData[]) {
  const foundNames = new Set(found.map((f) => `${f.keyed ? "keyed" : "non-keyed"}/${f.name}`));
  const missing = requested.map(String).filter((name) => !foundNames.has(name));
  if (missing.length > 0) {
    throw new Error(
      `Framework(s) not found by the server: ${missing.join(", ")}. Check the name and that package.json and package-lock.json exist.`
    );
  }
}

export const wait = (delay = 1000) => {
  console.log(`Waiting for ${delay} ms`);
  if (delay === 0) return Promise.resolve();
  else return new Promise((res) => setTimeout(res, delay));
};

