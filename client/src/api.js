export function createApi(supabase) {
  return async function api(path, { method = 'GET', body } = {}) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
      const expired = new Error('Your session has expired. Please sign in again.');
      expired.status = 401;
      throw expired;
    }
    let response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store', signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new Error('We could not connect. Check your connection and try again.');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const failure = new Error(payload.error || 'The request could not be completed. Please try again.');
      failure.status = response.status;
      failure.code = payload.code;
      throw failure;
    }
    return payload;
  };
}
