// src/mocks/browser.js
import { setupWorker } from 'msw/browser';

import { handlers } from './handlers';
console.log('sdafsdf3 setupWorker', setupWorker);

export const worker = setupWorker(...handlers);
await worker.start();
