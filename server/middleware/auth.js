function reportVerificationFailure(error) {
  // Keep credentials, user details, and raw upstream messages out of logs.
  console.error('Supabase sign-in verification failed', {
    name: error?.name,
    status: error?.status,
    code: error?.code,
    cause: error?.cause?.code,
  });
}

export function requireAuth(services) {
  return async (req, res, next) => {
    const authorization = req.get('authorization');
    const match = authorization?.match(/^Bearer ([^\s]+)$/i);
    if (!match || match[1].length > 16384) {
      return res.status(401).json({ error: 'Sign in to continue.' });
    }

    try {
      const { data, error } = await services.verifyUser(match[1]);
      if (error || !data?.user || data.user.is_anonymous) {
        if (error?.status >= 500 || error?.name === 'AuthRetryableFetchError') {
          reportVerificationFailure(error);
          return res.status(503).json({ error: 'Sign-in verification is unavailable. Please try again.' });
        }
        return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
      }
      req.user = data.user;
      req.database = services.forUser(match[1]);
      return next();
    } catch (error) {
      reportVerificationFailure(error);
      return res.status(503).json({ error: 'Sign-in verification is unavailable. Please try again.' });
    }
  };
}
