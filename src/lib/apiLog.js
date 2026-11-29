export function logApiResponse(route, response) {
  console.log(JSON.stringify({ time: new Date().toISOString(), route, status: response.status }));
  return response;
}

export function withApiLog(route, handler) {
  return async (...args) => {
    try {
      return logApiResponse(route, await handler(...args));
    } catch (error) {
      const databaseOffline = ['MongoNetworkError', 'MongoNetworkTimeoutError', 'MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoNotConnectedError'].includes(error?.name);
      const status = databaseOffline ? 503 : (error?.status ?? 500);
      const message = databaseOffline ? 'Unable to reach MongoDB. Check the connection settings.'
        : status === 500 ? 'Unexpected server error.' : error.message;
      const body = status === 400 && error.issues ? { error: message, issues: error.issues } : { error: message };
      return logApiResponse(route, Response.json(body, { status }));
    }
  };
}
