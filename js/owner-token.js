window.coloresOwnerToken = function (messages) {
  const storageKey = 'colores-owner-token';
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  try {
    const savedToken = window.localStorage.getItem(storageKey);
    if (savedToken && uuidPattern.test(savedToken)) return savedToken;
    if (typeof window.crypto?.randomUUID !== 'function') {
      throw new Error(messages.owner_token_error);
    }

    const token = window.crypto.randomUUID();
    window.localStorage.setItem(storageKey, token);
    return token;
  } catch (error) {
    if (error.message === messages.owner_token_error) throw error;
    throw new Error(messages.owner_token_storage_error);
  }
};
