// jsdom ofrece el DOM; Node/Undici aportan las APIs web que necesita MSW 2.
const { TextDecoder, TextEncoder } = require("node:util");
const {
  ReadableStream,
  TransformStream,
  WritableStream,
} = require("node:stream/web");
const { BroadcastChannel, MessagePort } = require("node:worker_threads");
const { Blob, File } = require("node:buffer");

Object.assign(globalThis, {
  TextDecoder,
  TextEncoder,
  ReadableStream,
  TransformStream,
  WritableStream,
  BroadcastChannel,
  MessagePort,
  Blob,
  File,
});
const { fetch, Headers, Request, Response } = require("undici");
// Conservar FormData de jsdom permite construirlo desde formularios del DOM.
Object.assign(globalThis, { fetch, Headers, Request, Response });
