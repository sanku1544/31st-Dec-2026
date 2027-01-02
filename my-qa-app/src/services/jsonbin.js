const cleanEnv = (value) =>
  String(value || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();

const API_KEY = cleanEnv(import.meta.env.VITE_JSONBIN_API_KEY);
const BIN_ID = cleanEnv(import.meta.env.VITE_JSONBIN_BIN_ID);
const BASE_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

const ensureConfig = () => {
  if (!API_KEY || !BIN_ID) {
    throw new Error(
      'Missing JSONBin environment variables (VITE_JSONBIN_API_KEY / VITE_JSONBIN_BIN_ID). Add them in Render → Environment Variables (no spaces) and trigger a Manual Deploy.'
    );
  }
};

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'X-Master-Key': API_KEY
});

const readApiError = async (response, fallback) => {
  try {
    const body = await response.json();
    const detail = body?.message || body?.error;
    if (detail) return `${fallback} (${response.status}: ${detail})`;
  } catch {
    // Ignore non-JSON error body
  }
  return `${fallback} (${response.status})`;
};

// Serialize writes in the same tab so rapid saves/deletes never overwrite each other
let writeQueue = Promise.resolve();
const enqueueWrite = (task) => {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
};

const putAnswers = async (updatedAnswers) => {
  const response = await fetch(BASE_URL, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ answers: updatedAnswers })
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Failed to save answer'));
  }

  const data = await response.json();
  return Array.isArray(data?.record?.answers)
    ? data.record.answers
    : updatedAnswers;
};

// 1. Always fetch the latest answers from the cloud (cache-busted via query param
// so browsers don't send extra Cache-Control/Pragma CORS headers)
export const getAnswers = async () => {
  ensureConfig();
  const response = await fetch(`${BASE_URL}/latest?t=${Date.now()}`, {
    method: 'GET',
    headers: { 'X-Master-Key': API_KEY }
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Failed to fetch answers'));
  }

  const data = await response.json();
  return Array.isArray(data?.record?.answers) ? data.record.answers : [];
};

// 2. Append a new answer without losing any previously saved answers
export const addAnswer = (newAnswer) =>
  enqueueWrite(async () => {
    ensureConfig();
    const currentAnswers = await getAnswers();
    const updatedAnswers = [...currentAnswers, newAnswer];
    return putAnswers(updatedAnswers);
  });

// 3. Delete a single answer by ID (for Admin)
export const deleteAnswer = (answerId) =>
  enqueueWrite(async () => {
    ensureConfig();
    const currentAnswers = await getAnswers();
    const updatedAnswers = currentAnswers.filter(
      (a) => String(a.id) !== String(answerId)
    );
    return putAnswers(updatedAnswers);
  });

// 4. Delete all answers (for Admin cleanup)
export const deleteAllAnswers = () =>
  enqueueWrite(async () => {
    ensureConfig();
    return putAnswers([]);
  });
