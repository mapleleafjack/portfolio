import test from 'node:test';
import assert from 'node:assert/strict';

import { isTextRoute, isWebGLAvailable } from '../webgl.js';

test('isTextRoute recognises routes that render without the 3D scene', () => {
  for (const path of ['/work', '/work/', '/work/lpa-extractor', '/work/contact-profiles', '/about', '/creative', '/creative/the-cloud']) {
    assert.equal(isTextRoute(path), true, path);
  }
  for (const path of ['/', '/chingsphere', '/torus', '/flyingsaucer', '/achievements', '/workbench']) {
    assert.equal(isTextRoute(path), false, path);
  }
});

test('isWebGLAvailable uses the result of the inline page probe', () => {
  const previousWindow = globalThis.window;
  try {
    globalThis.window = { __WEBGL_AVAILABLE__: false };
    assert.equal(isWebGLAvailable(), false);
    globalThis.window = { __WEBGL_AVAILABLE__: true };
    assert.equal(isWebGLAvailable(), true);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('isWebGLAvailable re-probes and reports false when context creation fails', () => {
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  try {
    globalThis.window = { WebGLRenderingContext: function WebGLRenderingContext() {} };
    globalThis.document = {
      createElement: () => ({
        getContext: () => null,
      }),
    };
    assert.equal(isWebGLAvailable(), false);
    assert.equal(globalThis.window.__WEBGL_AVAILABLE__, false);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
