export function logApiResponse(route, response) {
  console.log(JSON.stringify({ time: new Date().toISOString(), route, status: response.status }));
  return response;
}

export function withApiLog(route, handler) {
  return async (...args) => {
    try {
      return logApiResponse(route, await handler(...args));
    } catch {
      return logApiResponse(route, Response.json({ error: 'Unexpected server error.' }, { status: 500 }));
    }
  };
}
