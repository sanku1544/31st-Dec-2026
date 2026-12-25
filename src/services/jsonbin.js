const API_KEY = (import.meta.env.VITE_JSONBIN_API_KEY || '').trim();
const BIN_ID = (import.meta.env.VITE_JSONBIN_BIN_ID || '').trim();
const BASE_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

const ensureConfig = () => {
  if (!API_KEY || !BIN_ID) {
    throw new Error(
      'Missing JSONBin environment variables (VITE_JSONBIN_API_KEY / VITE_JSONBIN_BIN_ID). Add them in your hosting dashboard and redeploy.'
    );
  }
};

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'X-Master-Key': API_KEY
});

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
    throw new Error(`Failed to update answers (${response.status})`);
  }

  const data = await response.json();
  return Array.isArray(data?.record?.answers)
    ? data.record.answers
    : updatedAnswers;
};

// 1. Always fetch the latest answers from the cloud (bypassing cache)
export const getAnswers = async () => {
  ensureConfig();
  const response = await fetch(`${BASE_URL}/latest`, {
    method: 'GET',
    headers: { 'X-Master-Key': API_KEY },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch answers (${response.status})`);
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
