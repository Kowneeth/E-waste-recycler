let accessToken: string | null = null
let refreshPromise: Promise<string | null> | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function clearAccessToken(): void {
  accessToken = null
}

export function setRefreshPromise(
  promise: Promise<string | null>,
): Promise<string | null> {
  refreshPromise = promise
  promise.finally(() => {
    if (refreshPromise === promise) {
      refreshPromise = null
    }
  })
  return promise
}

export function getRefreshPromise(): Promise<string | null> | null {
  return refreshPromise
}
