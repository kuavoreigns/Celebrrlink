export const MESSAGE_LIMIT = 280;
export const SENDER_LIMIT = 48;
export const REQUEST_BODY_LIMIT = 8_192;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function countCharacters(value) {
  return Array.from(value).length;
}

export function validateMessagePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.message !== 'string') {
    throw new RequestError(400, 'Write a message before adding your gift.');
  }

  const message = payload.message.trim();
  const sender = payload.sender === undefined || payload.sender === null ? '' : payload.sender;
  if (typeof sender !== 'string') {
    throw new RequestError(400, 'Please enter a valid name, or leave it blank.');
  }
  if (payload.website !== undefined && (typeof payload.website !== 'string' || payload.website.trim())) {
    throw new RequestError(400, 'This request could not be accepted.');
  }
  if (!message) throw new RequestError(400, 'Write a message before adding your gift.');
  if (countCharacters(message) > MESSAGE_LIMIT) {
    throw new RequestError(400, `Keep your message to ${MESSAGE_LIMIT} characters or fewer.`);
  }
  if (countCharacters(sender.trim()) > SENDER_LIMIT) {
    throw new RequestError(400, `Keep your name to ${SENDER_LIMIT} characters or fewer.`);
  }

  return { message, sender: sender.trim() };
}
