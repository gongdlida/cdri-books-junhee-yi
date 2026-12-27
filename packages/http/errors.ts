/** 서버가 4xx나 5xx로 답했다. */
export class HttpError extends Error {
  override name = 'HttpError'
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(`HTTP ${status}`)
    this.status = status
    this.body = body
  }
}

/** 성공했다고 답했지만 내용이 JSON이 아니다. */
export class ParseError extends Error {
  override name = 'ParseError'
}

/** 정한 시간 안에 응답이 오지 않았다. */
export class TimeoutError extends Error {
  override name = 'TimeoutError'
}

/** 서버에 닿지 못했다. 인터넷이 끊겼을 때도 여기에 해당한다. */
export class NetworkError extends Error {
  override name = 'NetworkError'
}
