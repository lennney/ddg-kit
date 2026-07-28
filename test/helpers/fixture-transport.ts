import type {
  Transport,
  TransportRequest,
  TransportResponse,
} from "../../src/internal/transport.js";

export type TransportFixture =
  | TransportResponse
  | Error
  | ((request: TransportRequest) => TransportResponse | Promise<TransportResponse>);

export class FixtureTransport implements Transport {
  readonly requests: TransportRequest[] = [];
  readonly #fixtures: TransportFixture[];

  constructor(fixtures: readonly TransportFixture[]) {
    this.#fixtures = [...fixtures];
  }

  async request(request: TransportRequest): Promise<TransportResponse> {
    this.requests.push(request);
    const fixture = this.#fixtures.shift();

    if (fixture === undefined) {
      throw new Error(`No fixture remains for ${request.url.toString()}`);
    }

    if (fixture instanceof Error) {
      throw fixture;
    }

    return typeof fixture === "function" ? fixture(request) : fixture;
  }
}

export function response(
  body: string,
  options: {
    readonly status?: number;
    readonly url?: string;
    readonly headers?: Readonly<Record<string, string>>;
  } = {},
): TransportResponse {
  return {
    body,
    headers: options.headers ?? {},
    status: options.status ?? 200,
    url: options.url ?? "https://duckduckgo.com/",
  };
}
