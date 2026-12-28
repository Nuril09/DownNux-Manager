import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (data instanceof ArrayBuffer) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var kError = /* @__PURE__ */ Symbol("error");
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                const num = +value;
                if (!Number.isInteger(num) || num < 8 || num > 15) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = num;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              const num = +value;
              if (!Number.isInteger(num) || num < 8 || num > 15) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = num;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        const buf = this.consume(2);
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter5 = __require("events");
    var https = __require("https");
    var http2 = __require("http");
    var net3 = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter5 {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          initAsClient(this, address, protocols, options);
        } else {
          this._autoPong = options.autoPong;
          this._closeTimeout = options.closeTimeout;
          this._isServer = true;
        }
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      websocket._autoPong = opts.autoPong;
      websocket._closeTimeout = opts.closeTimeout;
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        req = websocket._req = request(opts);
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net3.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net3.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong) websocket.pong(data, !this._isServer, NOOP);
      websocket.emit("ping", data);
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/.pnpm/ws@8.22.2/node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter5 = __require("events");
    var http2 = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING2 = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter5 {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING2;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = +req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== 13 && version !== 8) {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === 8 ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING2) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// apps/daemon/src/main.ts
import fs11 from "node:fs";
import path11 from "node:path";
import { promisify as promisify4 } from "node:util";
import { execFile as execFile4, spawn as spawn5 } from "node:child_process";

// packages/shared/src/constants.ts
var APP_ID = "downnux";
var CHROME_EXTENSION_ID = "jdhhdpoliajghadogfdhbcjmnjhflcje";
var PROTOCOL_VERSION = 1;
var LIMITS = {
  /** aria2 membatasi max-connection-per-server di 16. Lihat docs/decisions.md. */
  maxConnections: 16,
  defaultConnections: 8,
  defaultMaxConcurrent: 3
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path: path12, errorMaps, issueData } = params;
  const fullPath = [...path12, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path12, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path12;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min2 = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min2 === null || ch.value > min2)
          min2 = ch.value;
      }
    }
    return min2;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min2 = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min2 === null || ch.value > min2)
          min2 = ch.value;
      }
    }
    return min2;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min2 = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min2 === null || ch.value > min2)
          min2 = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min2) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min2 = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min2 === null || ch.value > min2)
          min2 = ch.value;
      }
    }
    return min2;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min2 = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min2 === null || ch.value > min2)
          min2 = ch.value;
      }
    }
    return min2 != null ? new Date(min2) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// packages/shared/src/task.ts
var TaskStatus = external_exports.enum([
  "queued",
  "downloading",
  "paused",
  "retrying",
  "merging",
  "completed",
  "failed",
  "canceled"
]);
var TaskSource = external_exports.enum(["manual", "browser", "clipboard", "cli"]);
var RequestHeaders = external_exports.object({
  cookie: external_exports.string().max(64 * 1024).optional(),
  referer: external_exports.string().max(8 * 1024).optional(),
  userAgent: external_exports.string().max(1024).optional(),
  format: external_exports.string().optional(),
  videoQuality: external_exports.string().optional(),
  audioQuality: external_exports.string().optional(),
  /** true = paksa lewat yt-dlp (stream atau halaman video yang tidak terlihat dari URL-nya). */
  media: external_exports.boolean().optional()
});
var AddTaskInput = external_exports.object({
  url: external_exports.string().min(1).refine(
    (u) => /^(https?:\/\/|magnet:\?)/i.test(u) || /\.torrent$/i.test(u) && (/^file:\/\//i.test(u) || !u.includes("://")) || u.startsWith("data:application/x-bittorrent"),
    "URL harus berupa http/https, magnet link (magnet:?), atau file .torrent"
  ),
  torrentBase64: external_exports.string().optional(),
  /** Folder tujuan absolut. Kosong = folder default dari pengaturan. */
  dir: external_exports.string().optional(),
  /** Nama file. Kosong = ditentukan dari server (Content-Disposition / URL). */
  filename: external_exports.string().max(255).optional(),
  connections: external_exports.number().int().min(1).max(LIMITS.maxConnections).optional(),
  headers: RequestHeaders.optional(),
  source: TaskSource.default("manual"),
  /** false = masukkan antrean dalam keadaan dijeda. */
  start: external_exports.boolean().default(true)
});
var TaskError = external_exports.object({
  code: external_exports.string(),
  message: external_exports.string()
});
var Task = external_exports.object({
  id: external_exports.string(),
  url: external_exports.string(),
  dir: external_exports.string(),
  /** Nama file final. Bisa kosong sampai server memberi tahu. */
  filename: external_exports.string(),
  status: TaskStatus,
  totalBytes: external_exports.number(),
  completedBytes: external_exports.number(),
  /** byte/detik, hanya bermakna saat downloading. */
  speed: external_exports.number(),
  connections: external_exports.number(),
  /** Jumlah koneksi yang benar-benar aktif saat ini. */
  activeConnections: external_exports.number(),
  source: TaskSource,
  retryCount: external_exports.number(),
  nextRetryAt: external_exports.number().nullable(),
  error: TaskError.nullable(),
  createdAt: external_exports.number(),
  updatedAt: external_exports.number(),
  completedAt: external_exports.number().nullable(),
  // Extended fields for BitTorrent & Advanced Segment/Speed Inspector
  isTorrent: external_exports.boolean().optional(),
  uploadSpeed: external_exports.number().optional(),
  uploadBytes: external_exports.number().optional(),
  numSeeders: external_exports.number().optional(),
  pieceLength: external_exports.number().optional(),
  numPieces: external_exports.number().optional(),
  bitfield: external_exports.string().optional(),
  speedHistory: external_exports.array(external_exports.number()).optional()
});

// packages/shared/src/settings.ts
var Settings = external_exports.object({
  // Tampilan & UI
  theme: external_exports.enum(["system", "light", "dark"]).default("system"),
  accentColor: external_exports.string().default("#6554c0"),
  blurLevel: external_exports.enum(["high", "low"]).default("high"),
  language: external_exports.enum(["en", "id"]).default("en"),
  // Folder & Penyimpanan
  downloadDir: external_exports.string().default(""),
  categoryDirs: external_exports.object({
    video: external_exports.string().default(""),
    music: external_exports.string().default(""),
    documents: external_exports.string().default(""),
    compressed: external_exports.string().default(""),
    programs: external_exports.string().default(""),
    other: external_exports.string().default("")
  }).default({
    video: "",
    music: "",
    documents: "",
    compressed: "",
    programs: "",
    other: ""
  }),
  rememberLastDir: external_exports.boolean().default(true),
  // Batas Kecepatan (Speed Limiter)
  speedLimiterEnabled: external_exports.boolean().default(false),
  speedLimitBytesPerSec: external_exports.number().int().min(0).default(0),
  // Koneksi & Engine
  defaultConnections: external_exports.number().int().min(1).max(LIMITS.maxConnections).default(LIMITS.defaultConnections),
  maxConcurrent: external_exports.number().int().min(1).max(32).default(LIMITS.defaultMaxConcurrent),
  autoResumeOnStart: external_exports.boolean().default(true),
  retryCount: external_exports.number().int().min(0).max(20).default(5),
  globalSpeedLimit: external_exports.number().int().min(0).default(0),
  aria2Path: external_exports.string().default(""),
  // Media & Video Quality Presets
  defaultVideoQuality: external_exports.enum(["best", "1080", "720", "480"]).default("best"),
  defaultAudioQuality: external_exports.enum(["320", "192", "128"]).default("320"),
  // Notifikasi & Pop-up
  showPreDownloadDialog: external_exports.boolean().default(true),
  notifyOnStart: external_exports.boolean().default(true),
  notifyOnComplete: external_exports.boolean().default(true),
  soundOnComplete: external_exports.boolean().default(false),
  onCompleteAction: external_exports.enum(["none", "openFile", "openFolder"]).default("none")
});
var SettingsPatch = Settings.partial();

// packages/shared/src/scheduler.ts
var ScheduleConfig = external_exports.object({
  enabled: external_exports.boolean().default(false),
  mode: external_exports.enum(["once", "recurring"]).default("recurring"),
  startTime: external_exports.string().default("01:00"),
  // Format "HH:mm"
  stopTime: external_exports.string().nullable().default("06:00"),
  // Format "HH:mm" atau null (tanpa batas)
  daysOfWeek: external_exports.array(external_exports.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
  // 0 = Minggu, 1 = Senin, ...
  maxSimultaneous: external_exports.number().int().min(1).max(10).default(1),
  onFinishAction: external_exports.enum(["none", "quit", "sleep", "shutdown"]).default("none")
});
var ScheduleConfigPatch = ScheduleConfig.partial();

// packages/shared/src/protocol.ts
var IdParams = external_exports.object({ id: external_exports.string() });
var MethodParams = {
  ping: external_exports.object({}).optional(),
  "task.add": AddTaskInput,
  "task.list": external_exports.object({}).optional(),
  "task.get": IdParams,
  "task.pause": IdParams,
  "task.resume": IdParams,
  "task.cancel": IdParams.extend({ keepPartial: external_exports.boolean().default(false) }),
  "task.remove": IdParams.extend({ deleteFile: external_exports.boolean().default(false) }),
  "task.pauseAll": external_exports.object({}).optional(),
  "task.resumeAll": external_exports.object({}).optional(),
  "task.openFolder": IdParams,
  "task.openFile": IdParams,
  "task.repair": IdParams,
  "task.probe": external_exports.object({ url: external_exports.string(), headers: external_exports.record(external_exports.string()).optional() }),
  "dialog.selectFolder": external_exports.object({ defaultPath: external_exports.string().optional() }).optional(),
  subscribe: external_exports.object({}).optional(),
  "settings.get": external_exports.object({}).optional(),
  "settings.update": SettingsPatch,
  "scheduler.get": external_exports.object({}).optional(),
  "scheduler.update": ScheduleConfigPatch,
  "scheduler.runNow": external_exports.object({}).optional(),
  /** Dipakai menu tray "Keluar": hentikan daemon. pauseAll=true menjeda semua dulu. */
  "daemon.shutdown": external_exports.object({ pauseAll: external_exports.boolean().default(false) }).optional(),
  "app.checkUpdate": external_exports.object({}).optional(),
  "app.rebuildDev": external_exports.object({}).optional()
};
var EXTENSION_METHODS = [
  "ping",
  "task.add",
  "task.list",
  "task.get",
  "task.pause",
  "task.resume"
];
function isMethod(m) {
  return Object.prototype.hasOwnProperty.call(MethodParams, m);
}

// packages/shared/src/media.ts
var AUDIO_HOSTS = ["spotify.com", "spotify.link", "spoti.fi", "soundcloud.com", "bandcamp.com"];
var VIDEO_HOSTS = [
  "youtube.com",
  "youtu.be",
  "tiktok.com",
  "vimeo.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "twitch.tv",
  "dailymotion.com",
  "reddit.com",
  "facebook.com",
  "kick.com"
];
function parseHttpUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}
function matchHost(url, hosts) {
  const host = parseHttpUrl(url)?.hostname.toLowerCase();
  return host && hosts.find((h) => host === h || host.endsWith(`.${h}`)) || null;
}
function mediaSiteDomain(url) {
  return matchHost(url, AUDIO_HOSTS) ?? matchHost(url, VIDEO_HOSTS);
}
function isAudioOnlySite(url) {
  return matchHost(url, AUDIO_HOSTS) !== null;
}
function isMediaSite(url) {
  return mediaSiteDomain(url) !== null;
}
function isStreamManifest(url) {
  return /\.(m3u8|mpd)$/i.test(parseHttpUrl(url)?.pathname ?? "");
}
function isMediaUrl(url) {
  return isMediaSite(url) || isStreamManifest(url);
}

// packages/shared/src/node/paths.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
function getAppPaths(env = process.env) {
  const override = env.UNDUH_HOME;
  if (override) {
    const root = path.resolve(override);
    return build({
      configDir: path.join(root, "config"),
      dataDir: path.join(root, "data"),
      stateDir: path.join(root, "state"),
      runtimeDir: path.join(root, "run")
    });
  }
  const home = os.homedir();
  if (process.platform === "win32") {
    const appData = env.APPDATA || path.join(home, "AppData", "Roaming");
    const localAppData = env.LOCALAPPDATA || path.join(home, "AppData", "Local");
    return build({
      configDir: path.join(appData, APP_ID),
      dataDir: path.join(localAppData, APP_ID),
      stateDir: path.join(localAppData, APP_ID, "state"),
      runtimeDir: path.join(os.tmpdir(), APP_ID)
    });
  }
  if (process.platform === "darwin") {
    const appSupport = path.join(home, "Library", "Application Support", APP_ID);
    const caches = path.join(home, "Library", "Caches", APP_ID);
    return build({
      configDir: appSupport,
      dataDir: appSupport,
      stateDir: caches,
      runtimeDir: path.join(os.tmpdir(), APP_ID)
    });
  }
  const uid = typeof process.getuid === "function" ? process.getuid() : 0;
  return build({
    configDir: path.join(env.XDG_CONFIG_HOME || path.join(home, ".config"), APP_ID),
    dataDir: path.join(env.XDG_DATA_HOME || path.join(home, ".local", "share"), APP_ID),
    stateDir: path.join(env.XDG_STATE_HOME || path.join(home, ".local", "state"), APP_ID),
    runtimeDir: env.XDG_RUNTIME_DIR ? path.join(env.XDG_RUNTIME_DIR, APP_ID) : path.join(os.tmpdir(), `${APP_ID}-${uid}`)
  });
}
function build(p) {
  return {
    ...p,
    socketPath: path.join(p.runtimeDir, "daemon.sock"),
    dbPath: path.join(p.dataDir, "state.db"),
    logDir: path.join(p.stateDir, "logs")
  };
}
function getUserDownloadDir(env = process.env) {
  const home = os.homedir();
  try {
    const cfg = path.join(env.XDG_CONFIG_HOME || path.join(home, ".config"), "user-dirs.dirs");
    const text = fs.readFileSync(cfg, "utf8");
    const m = text.match(/^XDG_DOWNLOAD_DIR="(.+)"$/m);
    if (m?.[1]) return m[1].replace(/^\$HOME/, home);
  } catch {
  }
  return path.join(home, "Downloads");
}
function ensurePrivateDir(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 448 });
}

// apps/daemon/src/db.ts
import fs2 from "node:fs";
import path2 from "node:path";
import { DatabaseSync } from "node:sqlite";
var MIGRATIONS = [
  `CREATE TABLE tasks (
     id TEXT PRIMARY KEY,
     url TEXT NOT NULL,
     dir TEXT NOT NULL,
     filename TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL,
     total_bytes INTEGER NOT NULL DEFAULT 0,
     completed_bytes INTEGER NOT NULL DEFAULT 0,
     connections INTEGER NOT NULL,
     source TEXT NOT NULL,
     headers_json TEXT,
     retry_count INTEGER NOT NULL DEFAULT 0,
     error_json TEXT,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL,
     completed_at INTEGER
   );
   CREATE INDEX tasks_status ON tasks(status);
   CREATE INDEX tasks_created ON tasks(created_at);`
];
var TaskStore = class {
  db;
  constructor(dbPath) {
    fs2.mkdirSync(path2.dirname(dbPath), { recursive: true, mode: 448 });
    this.db = new DatabaseSync(dbPath);
    if (process.platform !== "win32") {
      try {
        fs2.chmodSync(dbPath, 384);
      } catch {
      }
    }
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 2000;");
    this.migrate();
  }
  migrate() {
    const row = this.db.prepare("PRAGMA user_version").get();
    for (let v = row.user_version; v < MIGRATIONS.length; v++) {
      this.db.exec("BEGIN");
      try {
        this.db.exec(MIGRATIONS[v]);
        this.db.exec(`PRAGMA user_version = ${v + 1}`);
        this.db.exec("COMMIT");
      } catch (err) {
        this.db.exec("ROLLBACK");
        throw err;
      }
    }
  }
  all() {
    const rows = this.db.prepare("SELECT * FROM tasks ORDER BY created_at ASC").all();
    return rows.map(fromRow);
  }
  upsert(t) {
    this.db.prepare(
      `INSERT INTO tasks (id, url, dir, filename, status, total_bytes, completed_bytes, connections,
                            source, headers_json, retry_count, error_json, created_at, updated_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           url=excluded.url, dir=excluded.dir, filename=excluded.filename, status=excluded.status,
           total_bytes=excluded.total_bytes, completed_bytes=excluded.completed_bytes,
           connections=excluded.connections, headers_json=excluded.headers_json,
           retry_count=excluded.retry_count, error_json=excluded.error_json,
           updated_at=excluded.updated_at, completed_at=excluded.completed_at`
    ).run(
      t.id,
      t.url,
      t.dir,
      t.filename,
      t.status,
      t.totalBytes,
      t.completedBytes,
      t.connections,
      t.source,
      t.headers ? JSON.stringify(t.headers) : null,
      t.retryCount,
      t.error ? JSON.stringify(t.error) : null,
      t.createdAt,
      t.updatedAt,
      t.completedAt
    );
  }
  delete(id) {
    this.db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  }
  close() {
    this.db.close();
  }
};
function fromRow(r) {
  return {
    id: r.id,
    url: r.url,
    dir: r.dir,
    filename: r.filename,
    status: r.status,
    totalBytes: r.total_bytes,
    completedBytes: r.completed_bytes,
    connections: r.connections,
    source: r.source,
    headers: r.headers_json ? JSON.parse(r.headers_json) : null,
    retryCount: r.retry_count,
    error: r.error_json ? JSON.parse(r.error_json) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    completedAt: r.completed_at
  };
}
function toPublicTask(t, runtime) {
  return {
    id: t.id,
    url: t.url,
    dir: t.dir,
    filename: t.filename,
    status: t.status,
    totalBytes: t.totalBytes,
    completedBytes: t.completedBytes,
    speed: runtime.speed,
    connections: t.connections,
    activeConnections: runtime.activeConnections,
    source: t.source,
    retryCount: t.retryCount,
    nextRetryAt: runtime.nextRetryAt,
    error: t.error,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    completedAt: t.completedAt,
    isTorrent: runtime.isTorrent ?? (t.url.startsWith("magnet:?") || t.url.endsWith(".torrent") || false),
    uploadSpeed: runtime.uploadSpeed ?? 0,
    uploadBytes: runtime.uploadBytes ?? 0,
    numSeeders: runtime.numSeeders ?? 0,
    pieceLength: runtime.pieceLength ?? 0,
    numPieces: runtime.numPieces ?? 0,
    bitfield: runtime.bitfield ?? "",
    speedHistory: runtime.speedHistory ?? []
  };
}

// apps/daemon/src/engine/aria2.ts
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import crypto from "node:crypto";
import fs3 from "node:fs";
import net from "node:net";
import os2 from "node:os";
import path3 from "node:path";

// apps/daemon/src/log.ts
var order = { debug: 10, info: 20, warn: 30, error: 40 };
var min = order[process.env.UNDUH_LOG_LEVEL || "info"] ?? order.info;
function write(level, scope, msg, extra) {
  if (order[level] < min) return;
  const line = `${(/* @__PURE__ */ new Date()).toISOString()} ${level.toUpperCase().padEnd(5)} [${scope}] ${msg}`;
  if (extra !== void 0) {
    const detail = extra instanceof Error ? extra.stack ?? extra.message : JSON.stringify(extra);
    process.stderr.write(`${line} ${detail}
`);
  } else {
    process.stderr.write(line + "\n");
  }
}
function logger(scope) {
  return {
    debug: (m, e) => write("debug", scope, m, e),
    info: (m, e) => write("info", scope, m, e),
    warn: (m, e) => write("warn", scope, m, e),
    error: (m, e) => write("error", scope, m, e)
  };
}

// apps/daemon/src/engine/aria2.ts
var log = logger("aria2");
var ERROR_KINDS = {
  "1": "limited",
  // unknown error
  "2": "transient",
  // timeout
  "3": "fatal",
  // resource not found (404)
  "4": "fatal",
  // terlalu banyak "not found"
  "5": "transient",
  // terlalu lambat
  "6": "transient",
  // masalah jaringan
  "7": "transient",
  // unfinished saat shutdown
  "8": "restart",
  // server tidak mendukung resume
  "9": "fatal",
  // disk penuh
  "10": "restart",
  // panjang piece berbeda dengan control file
  "11": "limited",
  // file yang sama sedang diunduh
  "13": "fatal",
  // file sudah ada
  "14": "fatal",
  // gagal rename
  "15": "fatal",
  // gagal membuka file yang ada
  "16": "fatal",
  // gagal membuat file
  "17": "fatal",
  // I/O error
  "18": "fatal",
  // gagal membuat folder
  "19": "transient",
  // DNS gagal (internet putus)
  "21": "transient",
  // perintah FTP gagal
  "22": "limited",
  // header HTTP tak terduga (403, 5xx, dll.)
  "23": "fatal",
  // terlalu banyak redirect
  "24": "fatal",
  // autentikasi HTTP gagal
  "29": "transient",
  // server overload
  "32": "fatal"
  // checksum gagal
};
function classifyAria2Error(code) {
  return code && ERROR_KINDS[code] || "limited";
}
async function killStaleAria2(pidFile) {
  if (process.platform === "win32") return;
  let pid;
  try {
    pid = Number(fs3.readFileSync(pidFile, "utf8").trim());
  } catch {
    return;
  }
  if (!pid) return;
  const isOurs = () => {
    try {
      const cmd = fs3.readFileSync(`/proc/${pid}/cmdline`, "utf8");
      return cmd.includes("aria2c") && cmd.includes("--stop-with-process=");
    } catch {
      return false;
    }
  };
  if (!isOurs()) return;
  log.warn(`Menghentikan aria2 lama (pid ${pid})`);
  try {
    process.kill(pid, "SIGTERM");
  } catch {
    return;
  }
  const deadline = Date.now() + 5e3;
  while (isOurs() && Date.now() < deadline) await sleep(100);
  if (isOurs()) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
    }
    await sleep(200);
  }
}
function findAria2Binary(preferred) {
  const isWin = process.platform === "win32";
  const exeName = isWin ? "aria2c.exe" : "aria2c";
  const binDir = process.env.DOWNNUX_BIN_DIR;
  const home = os2.homedir();
  const candidates = [
    preferred,
    process.env.UNDUH_ARIA2C,
    binDir ? path3.join(binDir, exeName) : void 0,
    // Bundled relative to Node binary or working directory
    path3.join(path3.dirname(process.execPath), "bin", exeName),
    path3.join(path3.dirname(process.execPath), exeName),
    path3.join(process.cwd(), "bin", exeName),
    path3.join(process.cwd(), exeName),
    // Standard system & homebrew locations
    path3.join(home, ".local", "bin", exeName),
    "/usr/bin/aria2c",
    "/usr/local/bin/aria2c",
    "/opt/homebrew/bin/aria2c",
    // PATH directories (split using proper platform delimiter : vs ;)
    ...(process.env.PATH ?? "").split(path3.delimiter).map((d) => d && path3.join(d, exeName))
  ];
  for (const c of candidates) {
    if (!c) continue;
    try {
      if (fs3.existsSync(c)) {
        return c;
      }
    } catch {
    }
  }
  return null;
}
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var Aria2Engine = class extends EventEmitter {
  constructor(opts) {
    super();
    this.opts = opts;
  }
  opts;
  name = "aria2";
  proc = null;
  port = 0;
  secret = crypto.randomBytes(24).toString("hex");
  rpcId = 0;
  ver = "";
  stopping = false;
  globalLimit = 0;
  restartAttempts = 0;
  version() {
    return this.ver;
  }
  async start() {
    this.stopping = false;
    const bin = findAria2Binary(this.opts.binary);
    if (!bin) {
      throw new Error(
        "aria2c tidak ditemukan. Pasang dengan `sudo apt install aria2` atau isi aria2Path di pengaturan."
      );
    }
    this.port = await freePort();
    fs3.mkdirSync(this.opts.logDir, { recursive: true });
    await killStaleAria2(this.opts.pidFile);
    const args = [
      "--enable-rpc=true",
      "--rpc-listen-all=false",
      `--rpc-listen-port=${this.port}`,
      `--rpc-secret=${this.secret}`,
      ...process.platform !== "win32" ? [`--stop-with-process=${process.pid}`] : [],
      // Konkurensi diatur oleh manager, bukan aria2.
      "--max-concurrent-downloads=64",
      "--continue=true",
      "--always-resume=true",
      "--auto-file-renaming=true",
      "--allow-overwrite=false",
      "--content-disposition-default-utf8=true",
      // aria2 menangani putus sesaat; putus lama ditangani manager (status "retrying").
      "--max-tries=5",
      "--retry-wait=3",
      "--connect-timeout=15",
      "--timeout=30",
      "--min-split-size=1M",
      // Simpan file kontrol sering agar crash/mati listrik kehilangan progres minimal.
      "--auto-save-interval=5",
      "--disk-cache=4M",
      "--file-allocation=none",
      "--summary-interval=0",
      "--console-log-level=warn",
      "--log-level=warn",
      `--log=${path3.join(this.opts.logDir, "aria2.log")}`,
      "--check-certificate=true",
      "--http-accept-gzip=false",
      // BitTorrent & Magnet engine settings
      "--enable-dht=true",
      "--enable-peer-exchange=true",
      "--bt-enable-lpd=true",
      "--bt-max-peers=128",
      "--follow-torrent=mem",
      "--seed-time=0",
      "--peer-id-prefix=-DN0040-",
      "--bt-tracker-connect-timeout=10",
      "--bt-tracker-timeout=10",
      "--bt-tracker=udp://tracker.opentrackr.org:1337/announce,udp://open.tracker.cl:1337/announce,udp://tracker.torrent.eu.org:451/announce,udp://open.stealth.si:80/announce,udp://tracker.moeking.me:6969/announce,http://tracker.openbittorrent.com:80/announce"
    ];
    if (this.globalLimit > 0) args.push(`--max-overall-download-limit=${this.globalLimit}`);
    const proc = spawn(bin, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true
    });
    this.proc = proc;
    let spawnErrMessage = "";
    proc.on("error", (err) => {
      spawnErrMessage = err.message;
      log.error(`Gagal menjalankan aria2c (${bin}): ${err.message}`);
    });
    if (proc.pid) {
      try {
        fs3.writeFileSync(this.opts.pidFile, String(proc.pid), { mode: 384 });
      } catch {
      }
    }
    proc.stderr?.setEncoding("utf8");
    proc.stderr?.on("data", (d) => log.warn(d.trim()));
    proc.on("exit", (code, signal) => {
      if (this.proc === proc) this.proc = null;
      if (this.stopping) return;
      log.error(`aria2 berhenti tak terduga (code=${code}, signal=${signal}). Menyalakan ulang...`);
      void this.restart();
    });
    const deadline = Date.now() + 1e4;
    for (; ; ) {
      if (spawnErrMessage) {
        throw new Error(`aria2 gagal start: ${spawnErrMessage}`);
      }
      try {
        const v = await this.rpc("aria2.getVersion");
        this.ver = v.version;
        break;
      } catch (err) {
        if (Date.now() > deadline || !this.proc) {
          try {
            proc.kill("SIGKILL");
          } catch {
          }
          throw new Error(`aria2 gagal start: ${err.message}`);
        }
        await sleep(100);
      }
    }
    this.restartAttempts = 0;
    log.info(`aria2 ${this.ver} siap (pid ${proc.pid}, port ${this.port})`);
  }
  async restart() {
    this.restartAttempts++;
    await sleep(Math.min(3e4, 500 * 2 ** this.restartAttempts));
    if (this.stopping) return;
    try {
      await this.start();
      this.emit("restarted");
    } catch (err) {
      log.error("Gagal menyalakan ulang aria2", err);
      void this.restart();
    }
  }
  async stop() {
    this.stopping = true;
    const proc = this.proc;
    if (!proc) return;
    const exited = new Promise((r) => proc.once("exit", () => r()));
    try {
      await this.rpc("aria2.shutdown");
    } catch {
      proc.kill("SIGTERM");
    }
    const timeout = sleep(5e3).then(() => "timeout");
    if (await Promise.race([exited, timeout]) === "timeout") proc.kill("SIGKILL");
    this.proc = null;
  }
  async add(spec) {
    const options = {
      dir: spec.dir,
      split: String(spec.connections),
      "max-connection-per-server": String(Math.min(16, spec.connections))
    };
    if (spec.filename) options.out = spec.filename;
    if (spec.speedLimit && spec.speedLimit > 0) options["max-download-limit"] = String(spec.speedLimit);
    const h = spec.headers;
    if (h?.cookie) options.header = [`Cookie: ${h.cookie}`];
    if (h?.referer) options.referer = h.referer;
    if (h?.userAgent) options["user-agent"] = h.userAgent;
    if (spec.torrentBase64) {
      return this.rpc("aria2.addTorrent", [spec.torrentBase64, [], options]);
    }
    if (spec.url.startsWith("file://") || path3.isAbsolute(spec.url)) {
      let filePath = spec.url.replace(/^file:\/\//i, "");
      if (process.platform === "win32" && /^\/[A-Za-z]:/.test(filePath)) {
        filePath = filePath.slice(1);
      }
      if (filePath.endsWith(".torrent") && fs3.existsSync(filePath)) {
        const b64 = fs3.readFileSync(filePath).toString("base64");
        return this.rpc("aria2.addTorrent", [b64, [], options]);
      }
    }
    return this.rpc("aria2.addUri", [[spec.url], options]);
  }
  async stopJob(gid) {
    try {
      await this.rpc("aria2.forceRemove", [gid]);
    } catch {
    }
    const deadline = Date.now() + 3e3;
    while (Date.now() < deadline) {
      try {
        const s = await this.rpc("aria2.tellStatus", [gid, ["status"]]);
        if (s.status !== "active" && s.status !== "waiting" && s.status !== "paused") break;
      } catch {
        break;
      }
      await sleep(50);
    }
    try {
      await this.rpc("aria2.removeDownloadResult", [gid]);
    } catch {
    }
  }
  async statusMany(gids) {
    const out = /* @__PURE__ */ new Map();
    if (gids.length === 0) return out;
    const keys = [
      "gid",
      "status",
      "totalLength",
      "completedLength",
      "downloadSpeed",
      "uploadSpeed",
      "uploadLength",
      "connections",
      "numSeeders",
      "pieceLength",
      "numPieces",
      "bitfield",
      "errorCode",
      "errorMessage",
      "files",
      "bittorrent",
      "infoHash",
      "followedBy"
    ];
    const calls = gids.map((gid) => ({
      methodName: "aria2.tellStatus",
      params: [`token:${this.secret}`, gid, keys]
    }));
    const results = await this.rpcRaw("system.multicall", [calls]);
    results.forEach((r, i) => {
      const gid = gids[i];
      if (!Array.isArray(r)) {
        out.set(gid, null);
        return;
      }
      const s = r[0];
      const isError = s.status === "error";
      const isTorrent = Boolean(s.bittorrent || s.infoHash);
      const torrentName = s.bittorrent?.info?.name;
      const filePath = s.files?.[0]?.path ?? "";
      out.set(gid, {
        state: s.status,
        totalBytes: Number(s.totalLength) || 0,
        completedBytes: Number(s.completedLength) || 0,
        speed: Number(s.downloadSpeed) || 0,
        uploadSpeed: Number(s.uploadSpeed) || 0,
        uploadBytes: Number(s.uploadLength) || 0,
        connections: Number(s.connections) || 0,
        numSeeders: Number(s.numSeeders) || 0,
        pieceLength: Number(s.pieceLength) || 0,
        numPieces: Number(s.numPieces) || 0,
        bitfield: s.bitfield || "",
        isTorrent,
        followedBy: s.followedBy,
        path: filePath || torrentName || "",
        error: isError ? {
          code: `aria2:${s.errorCode ?? "?"}`,
          message: s.errorMessage || `aria2 error ${s.errorCode}`,
          kind: classifyAria2Error(s.errorCode)
        } : null
      });
    });
    return out;
  }
  async setGlobalSpeedLimit(bytesPerSec) {
    this.globalLimit = bytesPerSec;
    if (this.proc) {
      await this.rpc("aria2.changeGlobalOption", [{ "max-overall-download-limit": String(bytesPerSec) }]);
    }
  }
  rpc(method, params = []) {
    return this.rpcRaw(method, [`token:${this.secret}`, ...params]);
  }
  async rpcRaw(method, params) {
    const res = await fetch(`http://127.0.0.1:${this.port}/jsonrpc`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: String(++this.rpcId), method, params }),
      signal: AbortSignal.timeout(1e4)
    });
    const body = await res.json();
    if (body.error) throw new Error(`${method}: ${body.error.message}`);
    return body.result;
  }
};

// apps/daemon/src/engine/hybrid.ts
import { EventEmitter as EventEmitter3 } from "node:events";

// apps/daemon/src/engine/ytdlp.ts
import { spawn as spawn2, execFile as execFile2 } from "node:child_process";
import { promisify as promisify2 } from "node:util";
import fs5 from "node:fs";
import os3 from "node:os";
import path5 from "node:path";
import crypto2 from "node:crypto";
import { EventEmitter as EventEmitter2 } from "node:events";

// apps/daemon/src/engine/spotify.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";
var execFileAsync = promisify(execFile);
var log2 = logger("spotify");
var SPOTIFY_HOST_RE = /(?:^|\.)(?:spotify\.com|spotify\.link|spoti\.fi)$/i;
var SPOTIFY_PATH_RE = /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|episode|album|playlist|artist|show)\/([a-zA-Z0-9]+)/i;
var CACHE_TTL_MS = 10 * 60 * 1e3;
var resolveCache = /* @__PURE__ */ new Map();
function isSpotifyUrl(rawUrl) {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    return SPOTIFY_HOST_RE.test(u.hostname);
  } catch {
    return false;
  }
}
function parseSpotifyPath(rawUrl) {
  try {
    const u = new URL(rawUrl.trim());
    const m = u.pathname.match(SPOTIFY_PATH_RE);
    if (!m || !m[1] || !m[2]) return null;
    return { kind: m[1].toLowerCase(), id: m[2] };
  } catch {
    return null;
  }
}
function formatDuration(ms) {
  if (!ms || ms <= 0) return "";
  const totalSec = Math.round(ms / 1e3);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
async function expandShortSpotifyUrl(rawUrl) {
  try {
    const u = new URL(rawUrl.trim());
    if (!/(?:^|\.)(?:spotify\.link|spoti\.fi)$/i.test(u.hostname)) {
      return rawUrl.trim();
    }
    const res = await fetch(u.toString(), {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      },
      signal: AbortSignal.timeout(8e3)
    });
    return res.url || rawUrl.trim();
  } catch (err) {
    log2.warn("Gagal memperluas short link Spotify:", err);
    return rawUrl.trim();
  }
}
function buildDisplayName(title, artists) {
  const cleanTitle = title.trim();
  const cleanArtists = artists.map((a) => a.trim()).filter(Boolean);
  if (cleanArtists.length > 0) {
    return `${cleanArtists.join(", ")} - ${cleanTitle}`;
  }
  return cleanTitle || "spotify-audio";
}
function buildSearchQuery(title, artists, kind) {
  const cleanTitle = title.trim();
  const cleanArtists = artists.map((a) => a.trim()).filter(Boolean);
  if (kind === "episode") {
    return [cleanArtists[0], cleanTitle, "podcast"].filter(Boolean).join(" ").trim();
  }
  if (cleanArtists.length > 0) {
    return `${cleanArtists.slice(0, 2).join(" ")} - ${cleanTitle} official audio`;
  }
  return `${cleanTitle} audio`;
}
async function resolveSpotifyUrl(rawUrl) {
  const expandedUrl = await expandShortSpotifyUrl(rawUrl);
  const parsed = parseSpotifyPath(expandedUrl);
  if (!parsed) {
    throw Object.assign(
      new Error("Link Spotify tidak dikenali. Gunakan link lagu (open.spotify.com/track/...) atau episode (open.spotify.com/episode/...)."),
      { kind: "fatal" }
    );
  }
  const cacheKey = `${parsed.kind}:${parsed.id}`;
  const cached = resolveCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }
  const canonicalUrl = `https://open.spotify.com/${parsed.kind}/${parsed.id}`;
  if (parsed.kind !== "track" && parsed.kind !== "episode") {
    let name;
    let trackCount;
    try {
      const embedRes = await fetch(`https://open.spotify.com/embed/${parsed.kind}/${parsed.id}`, {
        signal: AbortSignal.timeout(8e3)
      });
      if (embedRes.ok) {
        const html = await embedRes.text();
        const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
        if (m?.[1]) {
          const entity = JSON.parse(m[1])?.props?.pageProps?.state?.data?.entity;
          name = entity?.name || entity?.title;
          if (Array.isArray(entity?.trackList)) trackCount = entity.trackList.length;
        }
      }
    } catch {
    }
    const label = parsed.kind === "playlist" ? "playlist" : parsed.kind === "album" ? "album" : parsed.kind;
    const result2 = {
      supported: false,
      collection: {
        kind: parsed.kind,
        id: parsed.id,
        canonicalUrl,
        name,
        trackCount
      },
      reason: `Link ${label} Spotify${name ? ` ("${name}")` : ""} belum didukung untuk unduhan massal. Salin link lagu (track) atau episode tunggalnya.`
    };
    resolveCache.set(cacheKey, { at: Date.now(), value: result2 });
    return result2;
  }
  let title = "";
  let artists = [];
  let durationMs = 0;
  let releaseYear;
  let coverUrl;
  try {
    const embedRes = await fetch(`https://open.spotify.com/embed/${parsed.kind}/${parsed.id}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9"
      },
      signal: AbortSignal.timeout(9e3)
    });
    if (embedRes.ok) {
      const html = await embedRes.text();
      const nextMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
      if (nextMatch?.[1]) {
        const data = JSON.parse(nextMatch[1]);
        const entity = data?.props?.pageProps?.state?.data?.entity;
        if (entity) {
          title = String(entity.title || entity.name || "").trim();
          if (Array.isArray(entity.artists)) {
            artists = entity.artists.map((a) => String(a?.name || "").trim()).filter(Boolean);
          } else if (typeof entity.subtitle === "string" && entity.subtitle.trim()) {
            artists = [entity.subtitle.trim()];
          }
          if (typeof entity.duration === "number" && entity.duration > 0) {
            durationMs = entity.duration;
          }
          const iso = entity.releaseDate?.isoString;
          if (typeof iso === "string" && iso.length >= 4) {
            releaseYear = iso.slice(0, 4);
          }
          coverUrl = entity.visualIdentity?.image?.[0]?.url || entity.coverArt?.sources?.[0]?.url || void 0;
        }
      }
    }
  } catch (err) {
    log2.warn("Gagal membaca metadata embed Spotify, mencoba fallback oEmbed:", err);
  }
  if (!title) {
    try {
      const oembedRes = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`, {
        signal: AbortSignal.timeout(7e3)
      });
      if (oembedRes.ok) {
        const oembed = await oembedRes.json();
        title = String(oembed.title || "").trim();
        if (!coverUrl && oembed.thumbnail_url) {
          coverUrl = oembed.thumbnail_url;
        }
      }
    } catch (err) {
      log2.warn("Gagal membaca metadata oEmbed Spotify:", err);
    }
  }
  if (!title) {
    throw Object.assign(
      new Error("Tidak dapat membaca metadata lagu dari link Spotify ini. Pastikan link publik dan valid."),
      { kind: "fatal" }
    );
  }
  const displayName = buildDisplayName(title, artists);
  const searchQuery = buildSearchQuery(title, artists, parsed.kind);
  const result = {
    supported: true,
    track: {
      kind: parsed.kind,
      id: parsed.id,
      canonicalUrl,
      title,
      artists,
      displayName,
      durationMs,
      releaseYear,
      coverUrl,
      searchQuery
    }
  };
  resolveCache.set(cacheKey, { at: Date.now(), value: result });
  return result;
}
var PENALTY_KEYWORDS = [
  "live",
  "remix",
  "cover",
  "sped up",
  "slowed",
  "nightcore",
  "8d",
  "karaoke",
  "instrumental",
  "mashup",
  "reaction",
  "tutorial",
  "guitar",
  "piano cover",
  "1 hour",
  "10 hours"
];
function pickBestYoutubeCandidate(candidates, track) {
  if (candidates.length === 0) return null;
  const targetSec = track.durationMs > 0 ? Math.round(track.durationMs / 1e3) : 0;
  const spotifyTitleLower = track.title.toLowerCase();
  const primaryArtistLower = (track.artists[0] || "").toLowerCase();
  let best = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const cand of candidates) {
    const titleLower = cand.title.toLowerCase();
    let score = 0;
    if (targetSec > 0 && cand.durationSec > 0) {
      const diff = Math.abs(cand.durationSec - targetSec);
      if (diff <= 5) score += 60;
      else if (diff <= 15) score += 45;
      else if (diff <= 30) score += 25;
      else if (diff <= 60) score += 5;
      else score -= Math.min(120, diff * 0.5);
    }
    if (titleLower.includes("official audio")) score += 28;
    else if (titleLower.includes("provided to youtube") || titleLower.includes("topic")) score += 24;
    else if (titleLower.includes("audio")) score += 14;
    else if (titleLower.includes("lyrics")) score += 10;
    if (titleLower.includes("official video") || titleLower.includes("music video")) {
      score -= 8;
    }
    if (spotifyTitleLower && titleLower.includes(spotifyTitleLower)) {
      score += 20;
    }
    if (primaryArtistLower && titleLower.includes(primaryArtistLower)) {
      score += 15;
    }
    for (const kw of PENALTY_KEYWORDS) {
      if (titleLower.includes(kw) && !spotifyTitleLower.includes(kw)) {
        score -= 35;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best || candidates[0] || null;
}
async function findBestYoutubeUrlForSpotify(ytDlpBin, track) {
  try {
    const { stdout } = await execFileAsync(
      ytDlpBin,
      [
        "--flat-playlist",
        "--no-warnings",
        "--print",
        "%(id)s;;;%(title)s;;;%(duration)s",
        `ytsearch5:${track.searchQuery}`
      ],
      { encoding: "utf8", timeout: 12e3, windowsHide: true }
    );
    const candidates = [];
    for (const rawLine of stdout.split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      const [id, title, durationStr] = line.split(";;;");
      if (!id || id === "NA") continue;
      const durationSec = Number(durationStr);
      candidates.push({
        id: id.trim(),
        title: (title || "").trim(),
        durationSec: Number.isFinite(durationSec) ? durationSec : 0
      });
    }
    const best = pickBestYoutubeCandidate(candidates, track);
    if (best) {
      log2.info(`Spotify "${track.displayName}" cocok ke YouTube: ${best.id} (${best.title}, ${best.durationSec}s)`);
      return `https://www.youtube.com/watch?v=${best.id}`;
    }
  } catch (err) {
    log2.warn("Pencarian kandidat YouTube gagal, fallback ke ytsearch1:", err);
  }
  return `ytsearch1:${track.searchQuery}`;
}

// apps/daemon/src/fsutil.ts
import fs4 from "node:fs";
import path4 from "node:path";
function sanitizeFilename(name) {
  let n = name.replace(/[\u0000-\u001f/\\]/g, "_").trim();
  if (process.platform === "win32") n = n.replace(/[<>:"|?*]/g, "_").replace(/[. ]+$/, "");
  if (n === "." || n === "..") n = "";
  n = n.replace(/^\.+/, (m) => m.length === n.length ? "" : m);
  while (Buffer.byteLength(n, "utf8") > 255) n = n.slice(0, -1);
  return n;
}
function shortenStem(name, maxBytes = 200) {
  const ext = path4.extname(name).slice(0, 10);
  const chars = [...name.slice(0, name.length - path4.extname(name).length)];
  while (Buffer.byteLength(chars.join(""), "utf8") > maxBytes) chars.pop();
  return chars.join("").trimEnd() + ext;
}
function uniqueName(dir, name, isTaken = () => false) {
  const ext = path4.extname(name);
  const stem = name.slice(0, name.length - ext.length);
  let candidate = name;
  for (let i = 2; fs4.existsSync(path4.join(dir, candidate)) || isTaken(candidate); i++) {
    candidate = `${stem} (${i})${ext}`;
  }
  return candidate;
}
var AUDIO_SOURCE_TAG = ".downnux-audio";
function deleteYtDlpPartials(dir, filename) {
  const stem = path4.basename(filename, path4.extname(filename));
  if (!stem) return;
  let entries = [];
  try {
    entries = fs4.readdirSync(dir);
  } catch {
    return;
  }
  for (const e of entries) {
    if (!e.startsWith(`${stem}.`)) continue;
    const rest = e.slice(stem.length);
    if (rest.startsWith(`${AUDIO_SOURCE_TAG}.`)) {
      unlinkQuiet(path4.join(dir, e));
      continue;
    }
    if (/^(\.f[\w-]+)?\.\w+(\.part(-Frag\d+(\.part)?)?|\.ytdl)$|^\.f\d[\w-]*\.\w+$|^\.temp\.\w+$/.test(rest)) {
      unlinkQuiet(path4.join(dir, e));
    }
  }
}
function resolveTargetDir(dir) {
  if (!path4.isAbsolute(dir) || dir.includes("\0")) {
    throw new Error(`Folder tujuan harus path absolut: ${dir}`);
  }
  const resolved = path4.resolve(dir);
  fs4.mkdirSync(resolved, { recursive: true });
  return resolved;
}
function safeJoin(dir, filename) {
  if (!filename) return null;
  const p = path4.resolve(dir, filename);
  if (path4.dirname(p) !== path4.resolve(dir)) return null;
  return p;
}
function unlinkQuiet(p) {
  try {
    fs4.unlinkSync(p);
  } catch {
  }
}

// apps/daemon/src/engine/ytdlp.ts
var execFileAsync2 = promisify2(execFile2);
var log3 = logger("ytdlp");
var NETWORK_ERROR = /timed out|getaddrinfo|failed to resolve|name resolution|network is unreachable|no route to host|connection (?:reset|refused|aborted|broken)|remote end closed|incompleteread|more expected|forcibly closed|actively refused|winerror 100\d\d|newconnectionerror|unable to connect/i;
function classifyYtDlpError(stderr) {
  if (/HTTP Error (?:403|408|429|5\d\d)/i.test(stderr)) return "limited";
  if (NETWORK_ERROR.test(stderr)) return "transient";
  if (/fragment \d+ not found|did not get any data blocks/i.test(stderr)) return "limited";
  return "fatal";
}
var ERROR_HINTS = [
  [
    /certificate_?verify|certificate subject name/i,
    "Koneksi ke situs ini dialihkan, biasanya karena diblokir penyedia internet."
  ],
  [
    /log ?in|logged.in|sign in|cookies|private|empty media response|rate-limit/i,
    "Video ini mungkin butuh login. Buka di browser lalu unduh lewat ekstensi DownNux."
  ],
  [/unable to obtain file audio codec/i, "Video ini tidak punya audio. Pilih format Video."]
];
function describeYtDlpError(stderr) {
  const line = (stderr.split(/\r?\n/).filter((l) => l.startsWith("ERROR:")).pop() ?? stderr.trim()).slice(0, 300);
  const hint = ERROR_HINTS.find(([re]) => re.test(line))?.[1];
  return hint ? `${hint} (${line})` : line;
}
function cookiesTxt(url, cookieHeader) {
  const { hostname, protocol } = new URL(url);
  const site = mediaSiteDomain(url);
  const secure = protocol === "https:" ? "TRUE" : "FALSE";
  const lines = ["# Netscape HTTP Cookie File"];
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (eq < 1 || !name || /[\t\r\n]/.test(name + value)) continue;
    const wide = site && !name.startsWith("__Host-");
    lines.push([wide ? `.${site}` : hostname, wide ? "TRUE" : "FALSE", "/", secure, "0", name, value].join("	"));
  }
  return lines.join("\n") + "\n";
}
async function killTree(cp) {
  if (!cp.pid || cp.exitCode !== null || cp.signalCode !== null) return;
  const closed = new Promise((r) => cp.once("close", () => r()));
  const signal = (sig) => {
    try {
      process.kill(-cp.pid, sig);
    } catch {
      cp.kill(sig);
    }
  };
  if (process.platform === "win32") {
    await execFileAsync2("taskkill", ["/pid", String(cp.pid), "/T", "/F"], { windowsHide: true }).catch(() => cp.kill());
  } else {
    signal("SIGTERM");
  }
  const timer = setTimeout(() => process.platform === "win32" ? cp.kill() : signal("SIGKILL"), 5e3);
  await Promise.race([closed, new Promise((r) => setTimeout(r, 7e3).unref())]);
  clearTimeout(timer);
}
async function tagMp3WithSpotifyMetadata(ffmpegBin, mp3Path, track) {
  const dir = path5.dirname(mp3Path);
  const tmpOut = path5.join(dir, `.downnux-tag-${crypto2.randomUUID()}.mp3`);
  let coverPath = null;
  try {
    if (track.coverUrl) {
      try {
        const res = await fetch(track.coverUrl, { signal: AbortSignal.timeout(4e3) });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 0 && buf.length < 5 * 1024 * 1024) {
            coverPath = path5.join(dir, `.downnux-cover-${crypto2.randomUUID()}.jpg`);
            fs5.writeFileSync(coverPath, buf);
          }
        }
      } catch {
        coverPath = null;
      }
    }
    const args = ["-y", "-i", mp3Path];
    if (coverPath) {
      args.push("-i", coverPath, "-map", "0:a", "-map", "1:v", "-c:a", "copy", "-c:v", "copy", "-disposition:v:0", "attached_pic");
    } else {
      args.push("-c", "copy");
    }
    args.push("-id3v2_version", "3", "-metadata", `title=${track.title}`);
    if (track.artists.length > 0) {
      args.push("-metadata", `artist=${track.artists.join(", ")}`);
    }
    if (track.releaseYear) {
      args.push("-metadata", `date=${track.releaseYear}`);
    }
    args.push("-metadata", `comment=Matched via Spotify (${track.canonicalUrl})`, tmpOut);
    await execFileAsync2(ffmpegBin, args, { timeout: 15e3, windowsHide: true });
    if (fs5.existsSync(tmpOut) && fs5.statSync(tmpOut).size > 0) {
      fs5.renameSync(tmpOut, mp3Path);
    }
  } catch (err) {
    log3.warn("Gagal menyematkan metadata ID3 Spotify, mempertahankan file MP3 asli:", err);
  } finally {
    try {
      if (fs5.existsSync(tmpOut)) fs5.unlinkSync(tmpOut);
    } catch {
    }
    try {
      if (coverPath && fs5.existsSync(coverPath)) fs5.unlinkSync(coverPath);
    } catch {
    }
  }
}
function withCookieFile(args, url, cookie) {
  const dir = fs5.mkdtempSync(path5.join(os3.tmpdir(), "downnux-ck-"));
  const file = path5.join(dir, "cookies.txt");
  fs5.writeFileSync(file, cookiesTxt(url, cookie), { mode: 384 });
  return {
    runArgs: [...args, "--cookies", file],
    cleanup: () => fs5.rmSync(dir, { recursive: true, force: true })
  };
}
function parseLine(line, status) {
  if (line.startsWith("FINAL:")) {
    status.finalPath = status.path = line.slice(6);
    return;
  }
  const m = line.match(/^P:([^/]*)\/([^:]*):(.*)$/);
  if (!m) return;
  const [completed, total, speed] = m.slice(1).map((v) => Math.round(Number(v)));
  if (completed > 0) status.completedBytes = completed;
  if (total > 0) status.totalBytes = total;
  if (speed >= 0) status.speed = speed;
}
var YtDlpEngine = class extends EventEmitter2 {
  name = "yt-dlp";
  jobs = /* @__PURE__ */ new Map();
  binaryPath = "";
  ffmpegPath = "";
  constructor() {
    super();
    this.resolveBinaries();
  }
  resolveBinaries() {
    const isWin = process.platform === "win32";
    const ytdlpExe = isWin ? "yt-dlp.exe" : "yt-dlp";
    const ffmpegExe = isWin ? "ffmpeg.exe" : "ffmpeg";
    const binDir = process.env.DOWNNUX_BIN_DIR;
    const home = os3.homedir();
    const ytdlpCandidates = [
      binDir ? path5.join(binDir, ytdlpExe) : void 0,
      path5.join(path5.dirname(process.execPath), "bin", ytdlpExe),
      path5.join(path5.dirname(process.execPath), ytdlpExe),
      path5.join(process.cwd(), "bin", ytdlpExe),
      path5.join(home, ".local/bin", ytdlpExe),
      "/usr/local/bin/yt-dlp",
      "/usr/bin/yt-dlp",
      "/opt/homebrew/bin/yt-dlp",
      ...(process.env.PATH ?? "").split(path5.delimiter).map((d) => d && path5.join(d, ytdlpExe))
    ];
    for (const c of ytdlpCandidates) {
      if (c && fs5.existsSync(c)) {
        this.binaryPath = c;
        break;
      }
    }
    if (!this.binaryPath) this.binaryPath = ytdlpExe;
    const ffmpegCandidates = [
      binDir ? path5.join(binDir, ffmpegExe) : void 0,
      path5.join(path5.dirname(process.execPath), "bin", ffmpegExe),
      path5.join(path5.dirname(process.execPath), ffmpegExe),
      path5.join(process.cwd(), "bin", ffmpegExe),
      path5.join(home, ".local/bin", ffmpegExe),
      "/usr/bin/ffmpeg",
      "/usr/local/bin/ffmpeg",
      "/opt/homebrew/bin/ffmpeg",
      ...(process.env.PATH ?? "").split(path5.delimiter).map((d) => d && path5.join(d, ffmpegExe))
    ];
    for (const c of ffmpegCandidates) {
      if (c && fs5.existsSync(c)) {
        this.ffmpegPath = c;
        break;
      }
    }
  }
  async start() {
    this.resolveBinaries();
  }
  async stop() {
    await Promise.all([...this.jobs.keys()].map((id) => this.stopJob(id)));
  }
  version() {
    return "yt-dlp";
  }
  async add(spec) {
    const jobId = `ytdlp-${crypto2.randomUUID()}`;
    let spotifyTrack = null;
    let downloadTargetUrl = spec.url;
    if (isSpotifyUrl(spec.url)) {
      const resolved = await resolveSpotifyUrl(spec.url);
      if (!resolved.supported) {
        throw Object.assign(new Error(resolved.reason), { kind: "fatal" });
      }
      spotifyTrack = resolved.track;
      downloadTargetUrl = await findBestYoutubeUrlForSpotify(this.binaryPath, spotifyTrack);
    }
    const isAudioOnly = Boolean(spotifyTrack) || isAudioOnlySite(spec.url) || spec.headers?.format === "audio" || Boolean(spec.filename && /\.(mp3|m4a|flac|wav|ogg|opus)$/i.test(spec.filename));
    const videoQuality = spec.headers?.videoQuality || "best";
    const audioQuality = spec.headers?.audioQuality || "320";
    let resolvedFilename = spec.filename || "";
    if (!resolvedFilename || resolvedFilename === "video.mp4" || resolvedFilename === "audio.mp3") {
      if (spotifyTrack) {
        const cleanTitle = spotifyTrack.displayName.replace(/[\/\\?%*:|"<>]/g, "_").trim();
        resolvedFilename = `${cleanTitle}.mp3`;
      } else {
        try {
          const { stdout } = await execFileAsync2(this.binaryPath, [
            "--js-runtimes",
            `node:${process.execPath}`,
            "--encoding",
            "utf-8",
            "--print",
            "%(title)s",
            "--no-playlist",
            downloadTargetUrl
          ], { encoding: "utf8", timeout: 15e3, windowsHide: true });
          const titleRes = stdout.trim();
          if (titleRes) {
            const cleanTitle = titleRes.replace(/[\/\\?%*:|"<>]/g, "_").trim();
            resolvedFilename = `${cleanTitle}.${isAudioOnly ? "mp3" : "mp4"}`;
          }
        } catch (err) {
          log3.warn("Could not pre-fetch yt-dlp filename:", err);
        }
      }
    } else if (isAudioOnly && !/\.(mp3|m4a|flac|wav|ogg|opus)$/i.test(resolvedFilename)) {
      resolvedFilename = `${resolvedFilename.replace(/\.mp4$/i, "")}.mp3`;
    }
    const isNewName = resolvedFilename !== "" && resolvedFilename !== spec.filename;
    resolvedFilename = shortenStem(resolvedFilename);
    if (isNewName) {
      const inUse = new Set([...this.jobs.values()].filter((j) => j.status.state === "active").map((j) => j.status.path));
      resolvedFilename = uniqueName(spec.dir, resolvedFilename, (n) => inUse.has(path5.join(spec.dir, n)));
    }
    const templateName = resolvedFilename.replaceAll("%", "%%");
    try {
      fs5.mkdirSync(spec.dir, { recursive: true });
    } catch {
    }
    const status = {
      state: "active",
      totalBytes: 0,
      completedBytes: 0,
      speed: 0,
      connections: 1,
      path: resolvedFilename ? path5.join(spec.dir, resolvedFilename) : "",
      error: null
    };
    const job = { status, process: null, stopped: false };
    this.jobs.set(jobId, job);
    const args = [
      "--js-runtimes",
      `node:${process.execPath}`,
      "--newline",
      "--encoding",
      "utf-8",
      "--progress-template",
      "P:%(progress.downloaded_bytes)s/%(progress.total_bytes,progress.total_bytes_estimate)s:%(progress.speed)s",
      "--print",
      "after_move:FINAL:%(filepath)s",
      "--no-quiet",
      "--no-simulate",
      "--progress",
      // Tanpa ini segmen yang gagal dilewati diam-diam dan videonya bolong.
      "--abort-on-unavailable-fragments",
      "--socket-timeout",
      "20",
      "-P",
      spec.dir,
      "--no-playlist"
    ];
    if (this.ffmpegPath) {
      args.push("--ffmpeg-location", this.ffmpegPath);
    }
    if (isAudioOnly) {
      const bitrateArg = audioQuality === "192" ? "192K" : audioQuality === "128" ? "128K" : "320K";
      const outputTemplate = resolvedFilename ? `${templateName.replace(/\.(mp3|m4a|flac|wav|ogg|opus)$/i, "")}${AUDIO_SOURCE_TAG}.%(ext)s` : `%(title)s${AUDIO_SOURCE_TAG}.%(ext)s`;
      args.push(
        "-f",
        "bestaudio/best",
        "-x",
        "--audio-format",
        "mp3",
        "--audio-quality",
        bitrateArg,
        "--add-metadata",
        "-o",
        outputTemplate
      );
    } else {
      let formatSelector = "bv*[vcodec^=avc]+ba[acodec^=mp4a]/bv*[vcodec^=avc]+ba/b[vcodec^=avc]/bv*+ba[acodec^=mp4a]/bv*+ba/b";
      let sortSpec = "vcodec:h264,acodec:m4a,res";
      if (videoQuality === "1080") {
        formatSelector = "bv*[height<=1080][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=1080][vcodec^=avc]+ba/b[height<=1080][vcodec^=avc]/bv*[height<=1080]+ba/b[height<=1080]/bv*+ba/b";
        sortSpec = "res:1080,vcodec:h264,acodec:m4a";
      } else if (videoQuality === "720") {
        formatSelector = "bv*[height<=720][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=720][vcodec^=avc]+ba/b[height<=720][vcodec^=avc]/bv*[height<=720]+ba/b[height<=720]/bv*+ba/b";
        sortSpec = "res:720,vcodec:h264,acodec:m4a";
      } else if (videoQuality === "480") {
        formatSelector = "bv*[height<=480][vcodec^=avc]+ba[acodec^=mp4a]/bv*[height<=480][vcodec^=avc]+ba/b[height<=480][vcodec^=avc]/bv*[height<=480]+ba/b[height<=480]/bv*+ba/b";
        sortSpec = "res:480,vcodec:h264,acodec:m4a";
      }
      args.push(
        "-f",
        formatSelector,
        "-S",
        sortSpec,
        "--merge-output-format",
        "mp4",
        "--recode-video",
        "mp4",
        "--postprocessor-args",
        "Merger:-movflags +faststart",
        "--postprocessor-args",
        "VideoConvertor:-c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart",
        "-o",
        templateName || "%(title)s.%(ext)s"
      );
    }
    const cookie = spotifyTrack ? void 0 : spec.headers?.cookie;
    const isKnownSite = mediaSiteDomain(downloadTargetUrl) !== null;
    if (!isKnownSite) {
      if (spec.headers?.referer) args.push("--referer", spec.headers.referer);
      if (spec.headers?.userAgent) args.push("--user-agent", spec.headers.userAgent);
    }
    const finish = async () => {
      let finalPath = status.finalPath || status.path;
      if (finalPath.includes(`${AUDIO_SOURCE_TAG}.`)) {
        const target = finalPath.replace(`${AUDIO_SOURCE_TAG}.`, ".");
        try {
          fs5.renameSync(finalPath, target);
          finalPath = status.finalPath = status.path = target;
        } catch (err) {
          log3.warn(`Gagal mengganti nama ${finalPath}`, err);
        }
      }
      if (spotifyTrack && this.ffmpegPath && finalPath && fs5.existsSync(finalPath)) {
        await tagMp3WithSpotifyMetadata(this.ffmpegPath, finalPath, spotifyTrack);
      }
      try {
        const { size } = fs5.statSync(finalPath);
        if (size > 0) status.totalBytes = status.completedBytes = size;
      } catch {
        if (status.totalBytes > 0) status.completedBytes = status.totalBytes;
      }
      status.speed = 0;
      status.state = "complete";
    };
    const run = (withCookies) => {
      const { runArgs, cleanup } = withCookies ? withCookieFile(args, downloadTargetUrl, cookie) : { runArgs: args, cleanup: () => {
      } };
      log3.info(`Menjalankan yt-dlp (cookie: ${withCookies ? "ya" : "tidak"}): ${downloadTargetUrl}`);
      const cp = this.spawnYtDlp([...runArgs, downloadTargetUrl]);
      job.process = cp;
      let stderr = "";
      let settled = false;
      const fail = (code, message, kind) => {
        status.speed = 0;
        status.error = { code, message, kind };
        status.state = "error";
      };
      cp.stdout.setEncoding("utf8");
      cp.stderr.setEncoding("utf8");
      let buffer = "";
      cp.stdout.on("data", (chunk) => {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) parseLine(line.trim(), status);
      });
      cp.stderr.on("data", (chunk) => {
        stderr = (stderr + chunk).slice(-16384);
      });
      cp.on("close", (code) => {
        cleanup();
        if (settled) return;
        settled = true;
        job.process = null;
        if (job.stopped) return;
        parseLine(buffer.trim(), status);
        if (code === 0) {
          void finish();
          return;
        }
        const kind = classifyYtDlpError(stderr);
        if (kind !== "transient" && !withCookies && cookie) {
          run(true);
          return;
        }
        fail(`ytdlp:${code}`, describeYtDlpError(stderr) || `yt-dlp exited with code ${code}`, kind);
      });
      cp.on("error", (err) => {
        cleanup();
        if (settled) return;
        settled = true;
        job.process = null;
        fail("ytdlp:spawn", err.message, "fatal");
      });
    };
    run(Boolean(cookie) && !isKnownSite);
    return jobId;
  }
  /** Dipisah supaya tes bisa mengganti prosesnya. */
  spawnYtDlp(args) {
    return spawn2(this.binaryPath, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      // Grup proses sendiri di POSIX, supaya ffmpeg ikut berhenti.
      detached: process.platform !== "win32"
    });
  }
  async stopJob(jobId) {
    const job = this.jobs.get(jobId);
    if (!job) return;
    job.stopped = true;
    this.jobs.delete(jobId);
    if (job.process) await killTree(job.process);
  }
  async statusMany(jobIds) {
    const out = /* @__PURE__ */ new Map();
    for (const id of jobIds) {
      out.set(id, this.jobs.get(id)?.status ?? null);
    }
    return out;
  }
  async setGlobalSpeedLimit(_bytesPerSec) {
  }
};

// apps/daemon/src/engine/hybrid.ts
var HybridEngine = class extends EventEmitter3 {
  name = "hybrid(aria2+yt-dlp)";
  aria2;
  ytdlp;
  jobRoutes = /* @__PURE__ */ new Map();
  constructor(aria2) {
    super();
    this.aria2 = aria2;
    this.ytdlp = new YtDlpEngine();
    this.aria2.on("restarted", () => {
      this.emit("restarted");
    });
  }
  async start() {
    await Promise.all([this.aria2.start(), this.ytdlp.start()]);
  }
  async stop() {
    await Promise.all([this.aria2.stop(), this.ytdlp.stop()]);
  }
  version() {
    return `${this.aria2.version()} + yt-dlp`;
  }
  async add(spec) {
    if (spec.headers?.media || isMediaUrl(spec.url)) {
      const jobId2 = await this.ytdlp.add(spec);
      this.jobRoutes.set(jobId2, "ytdlp");
      return jobId2;
    }
    const jobId = await this.aria2.add(spec);
    this.jobRoutes.set(jobId, "aria2");
    return jobId;
  }
  async stopJob(jobId) {
    const route = this.jobRoutes.get(jobId);
    if (route === "ytdlp" || jobId.startsWith("ytdlp-")) {
      await this.ytdlp.stopJob(jobId);
    } else {
      await this.aria2.stopJob(jobId);
    }
  }
  async statusMany(jobIds) {
    const aria2Ids = [];
    const ytdlpIds = [];
    for (const id of jobIds) {
      const route = this.jobRoutes.get(id);
      if (route === "ytdlp" || id.startsWith("ytdlp-")) {
        ytdlpIds.push(id);
      } else {
        aria2Ids.push(id);
      }
    }
    const [aria2Map, ytdlpMap] = await Promise.all([
      aria2Ids.length > 0 ? this.aria2.statusMany(aria2Ids) : Promise.resolve(/* @__PURE__ */ new Map()),
      ytdlpIds.length > 0 ? this.ytdlp.statusMany(ytdlpIds) : Promise.resolve(/* @__PURE__ */ new Map())
    ]);
    const combined = /* @__PURE__ */ new Map();
    for (const [k, v] of aria2Map) combined.set(k, v);
    for (const [k, v] of ytdlpMap) combined.set(k, v);
    return combined;
  }
  async setGlobalSpeedLimit(bytesPerSec) {
    await this.aria2.setGlobalSpeedLimit(bytesPerSec);
  }
};

// apps/daemon/src/manager.ts
import crypto3 from "node:crypto";
import { EventEmitter as EventEmitter4 } from "node:events";
import { spawn as spawn3 } from "node:child_process";
import fs6 from "node:fs";
import os4 from "node:os";
import path6 from "node:path";
var log4 = logger("manager");
function spawnDetached(bin, args, env) {
  try {
    const child = spawn3(bin, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      windowsVerbatimArguments: true,
      ...env ? { env } : {}
    });
    child.on("error", (err) => {
      log4.debug(`Detached process (${bin}) gagal:`, err.message);
    });
    child.unref();
  } catch (err) {
    log4.debug(`Gagal spawn (${bin}):`, err);
  }
}
function sendDesktopNotification(title, body) {
  if (process.platform === "linux") {
    spawnDetached("notify-send", ["-i", "downnux", "-a", "DownNux Manager", title, body], {
      ...process.env,
      DISPLAY: process.env.DISPLAY || ":0",
      WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || "wayland-0"
    });
  } else if (process.platform === "darwin") {
    spawnDetached("osascript", [
      "-e",
      `display notification ${JSON.stringify(body)} with title ${JSON.stringify(title)}`
    ]);
  }
}
function openPathNative(targetPath, select = false) {
  try {
    if (process.platform === "win32") {
      if (select) {
        spawnDetached("explorer.exe", [`/select,"${targetPath}"`]);
      } else {
        spawnDetached("explorer.exe", [`"${targetPath}"`]);
      }
    } else if (process.platform === "darwin") {
      if (select) {
        spawnDetached("open", ["-R", targetPath]);
      } else {
        spawnDetached("open", [targetPath]);
      }
    } else {
      const env = { ...process.env };
      if (!env.DISPLAY) env.DISPLAY = ":0";
      if (select && fs6.existsSync(targetPath)) {
        const child = spawn3("nautilus", ["--select", targetPath], {
          detached: true,
          stdio: "ignore",
          env
        });
        child.on("error", () => {
          spawnDetached("xdg-open", [path6.dirname(targetPath)], env);
        });
        child.unref();
      } else {
        spawnDetached("xdg-open", [targetPath], env);
      }
    }
  } catch (err) {
    log4.warn(`Gagal membuka path (${targetPath}):`, err);
  }
}
var ManagerError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
  code;
};
var TICK_MS = 1e3;
var PERSIST_EVERY_TICKS = 5;
var LIMITED_RETRY_MAX = 8;
var RESTART_MAX = 3;
var BACKOFF_BASE_MS = 2e3;
var BACKOFF_MAX_MS = 6e4;
var DownloadManager = class extends EventEmitter4 {
  constructor(store, engine, settings) {
    super();
    this.store = store;
    this.engine = engine;
    this.settings = settings;
  }
  store;
  engine;
  settings;
  tasks = /* @__PURE__ */ new Map();
  rt = /* @__PURE__ */ new Map();
  ticker = null;
  ticking = false;
  tickCount = 0;
  restartCounts = /* @__PURE__ */ new Map();
  /** Muat state dan lanjutkan download yang terputus (crash, reboot, atau kill). */
  init() {
    const autoResume = this.settings.get().autoResumeOnStart;
    for (const t of this.store.all()) {
      if (t.status === "downloading" || t.status === "retrying" || t.status === "merging") {
        t.status = autoResume ? "queued" : "paused";
        t.updatedAt = Date.now();
        this.store.upsert(t);
      }
      this.tasks.set(t.id, t);
      this.rt.set(t.id, emptyRuntime());
    }
    this.engine.on("restarted", () => this.onEngineRestarted());
    this.ticker = setInterval(() => void this.tick(), TICK_MS);
    this.schedule();
  }
  async shutdown() {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
    for (const [id, r] of this.rt) {
      if (r.retryTimer) clearTimeout(r.retryTimer);
      const t = this.tasks.get(id);
      if (t) this.store.upsert(t);
    }
  }
  list() {
    return [...this.tasks.values()].map((t) => this.toPublic(t));
  }
  get(id) {
    return this.toPublic(this.mustGet(id));
  }
  add(raw) {
    const input = AddTaskInput.parse(raw);
    const s = this.settings.get();
    const dir = resolveTargetDir(input.dir || this.settings.downloadDir());
    const now = Date.now();
    let defaultReferer = "";
    try {
      defaultReferer = new URL(input.url).origin + "/";
    } catch {
    }
    const headers = {
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      referer: defaultReferer,
      ...input.headers || {}
    };
    let filename = input.filename ? sanitizeFilename(input.filename) : "";
    if (filename && usesYtDlp(input.url, input.headers)) {
      const active = [...this.tasks.values()].filter((x) => x.dir === dir && !isFinal(x.status));
      filename = uniqueName(
        dir,
        shortenStem(filename),
        (n) => active.some((x) => x.filename.toLowerCase() === n.toLowerCase())
      );
    }
    const t = {
      id: crypto3.randomUUID(),
      url: input.url,
      dir,
      filename,
      status: input.start ? "queued" : "paused",
      totalBytes: 0,
      completedBytes: 0,
      connections: input.connections ?? s.defaultConnections,
      source: input.source,
      headers,
      retryCount: 0,
      error: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null
    };
    const rt = emptyRuntime();
    if (input.torrentBase64) rt.torrentBase64 = input.torrentBase64;
    this.tasks.set(t.id, t);
    this.rt.set(t.id, rt);
    this.store.upsert(t);
    log4.info(`Tambah ${t.id} ${t.url}`);
    if (s.notifyOnStart) {
      const title = s.language === "en" ? "DownNux Manager \xB7 Download Started" : "DownNux Manager \xB7 Unduhan Dimulai";
      const body = t.filename || "Starting download...";
      sendDesktopNotification(title, body);
    }
    this.emitTask(t);
    this.schedule();
    return this.toPublic(t);
  }
  async pause(id) {
    const t = this.mustGet(id);
    if (t.status === "paused") return this.toPublic(t);
    if (isFinal(t.status)) throw new ManagerError("INVALID_STATE", `Tidak bisa jeda download berstatus ${t.status}`);
    await this.releaseJob(t);
    this.setStatus(t, "paused");
    this.schedule();
    return this.toPublic(t);
  }
  resume(id) {
    const t = this.mustGet(id);
    if (t.status !== "paused" && t.status !== "failed") {
      if (t.status === "queued" || t.status === "downloading" || t.status === "retrying") return this.toPublic(t);
      throw new ManagerError("INVALID_STATE", `Tidak bisa melanjutkan download berstatus ${t.status}`);
    }
    t.retryCount = 0;
    t.error = null;
    this.restartCounts.delete(t.id);
    this.setStatus(t, "queued");
    this.schedule();
    return this.toPublic(t);
  }
  /** Satu-satunya aksi pengguna yang menghentikan download secara permanen (PRD 6.2). */
  async cancel(id, keepPartial = false) {
    const t = this.mustGet(id);
    if (t.status === "canceled") return this.toPublic(t);
    if (t.status === "completed") throw new ManagerError("INVALID_STATE", "Download sudah selesai; gunakan hapus.");
    await this.releaseJob(t);
    if (this.restoreBackup(t, "Perbaikan dibatalkan; file lama dipulihkan.")) {
      this.schedule();
      return this.toPublic(t);
    }
    if (!keepPartial) this.deletePartial(t);
    this.setStatus(t, "canceled");
    log4.info(`Batal ${t.id} (keepPartial=${keepPartial})`);
    this.schedule();
    return this.toPublic(t);
  }
  async remove(id, deleteFile = false) {
    const t = this.mustGet(id);
    if (!isFinal(t.status)) {
      await this.releaseJob(t);
      this.deletePartial(t);
      if (!deleteFile) this.restoreBackup(t, "");
    }
    if (deleteFile) {
      unlinkQuiet(this.backupPath(t));
      const p = safeJoin(t.dir, t.filename);
      if (p) unlinkQuiet(p);
      this.deletePartial(t);
    }
    this.tasks.delete(id);
    this.rt.delete(id);
    this.store.delete(id);
    this.emit("removed", id);
    this.schedule();
  }
  async pauseAll() {
    let n = 0;
    for (const t of [...this.tasks.values()]) {
      if (t.status === "queued" || t.status === "downloading" || t.status === "retrying") {
        await this.pause(t.id);
        n++;
      }
    }
    return n;
  }
  resumeAll() {
    let n = 0;
    for (const t of this.tasks.values()) {
      if (t.status === "paused") {
        this.resume(t.id);
        n++;
      }
    }
    return n;
  }
  openFolder(id) {
    const t = this.mustGet(id);
    const targetDir = t.dir || path6.join(os4.homedir(), "Downloads");
    const targetFile = t.filename ? path6.join(targetDir, t.filename) : "";
    if (targetFile && fs6.existsSync(targetFile)) {
      openPathNative(targetFile, true);
    } else {
      openPathNative(targetDir, false);
    }
    return { ok: true };
  }
  openFile(id) {
    const t = this.mustGet(id);
    const targetDir = t.dir || path6.join(os4.homedir(), "Downloads");
    const targetFile = t.filename ? path6.join(targetDir, t.filename) : "";
    if (targetFile && fs6.existsSync(targetFile)) {
      openPathNative(targetFile, false);
    } else {
      openPathNative(targetDir, false);
    }
    return { ok: true };
  }
  /**
   * Unduh ulang dari nol. File yang sudah selesai disisihkan dulu dan baru dihapus setelah
   * unduhan baru berhasil, jadi repair yang gagal tidak menghilangkan file pengguna.
   */
  async repair(id) {
    const t = this.mustGet(id);
    const p = safeJoin(t.dir, t.filename);
    if (t.status === "completed" && p && fs6.existsSync(p)) {
      try {
        fs6.renameSync(p, this.backupPath(t));
      } catch (err) {
        throw new ManagerError("INVALID_STATE", `File sedang dipakai atau tidak bisa dipindahkan: ${err.message}`);
      }
    }
    await this.releaseJob(t);
    this.deletePartial(t);
    const torrentBase64 = this.runtime(t.id).torrentBase64;
    t.completedBytes = 0;
    t.error = null;
    t.connections = t.connections || 8;
    this.rt.set(t.id, { ...emptyRuntime(), torrentBase64 });
    this.setStatus(t, "queued");
    this.store.upsert(t);
    this.emit("task", this.toPublic(t));
    this.schedule();
    log4.info(`Repair / Restart task ${t.id} (${t.filename})`);
    return this.toPublic(t);
  }
  notifyCompletion(t) {
    const s = this.settings.get();
    if (s.notifyOnComplete) {
      const title = s.language === "en" ? "DownNux Manager \xB7 Download Completed" : "DownNux Manager \xB7 Unduhan Selesai";
      const body = t.filename || "File";
      sendDesktopNotification(title, body);
    }
    if (s.onCompleteAction === "openFolder") {
      this.openFolder(t.id);
    } else if (s.onCompleteAction === "openFile") {
      this.openFile(t.id);
    }
  }
  // ---------------------------------------------------------------------------
  mustGet(id) {
    const t = this.tasks.get(id);
    if (!t) throw new ManagerError("NOT_FOUND", `Download ${id} tidak ditemukan`);
    return t;
  }
  runtime(id) {
    let r = this.rt.get(id);
    if (!r) {
      r = emptyRuntime();
      this.rt.set(id, r);
    }
    return r;
  }
  /** Mulai download yang menunggu, sesuai batas download bersamaan. */
  schedule() {
    const max = this.settings.get().maxConcurrent;
    let running = 0;
    for (const t of this.tasks.values()) {
      if (this.runtime(t.id).jobId) running++;
    }
    if (running >= max) return;
    const queued = [...this.tasks.values()].filter((t) => t.status === "queued" && !this.runtime(t.id).jobId).sort((a, b) => a.createdAt - b.createdAt);
    for (const t of queued) {
      if (running >= max) break;
      running++;
      void this.startJob(t);
    }
  }
  async startJob(t) {
    const r = this.runtime(t.id);
    r.nextRetryAt = null;
    r.jobId = "pending";
    const seq = ++r.startSeq;
    const isStale = () => r.startSeq !== seq || this.rt.get(t.id) !== r || !this.tasks.has(t.id);
    this.setStatus(t, "downloading");
    try {
      const jobId = await this.engine.add({
        url: t.url,
        dir: t.dir,
        filename: t.filename || void 0,
        connections: t.connections,
        headers: t.headers ?? void 0,
        torrentBase64: r.torrentBase64
      });
      if (isStale()) {
        await this.engine.stopJob(jobId);
        return;
      }
      r.jobId = jobId;
      try {
        const statuses = await this.engine.statusMany([jobId]);
        const s = statuses.get(jobId);
        if (s?.path && (!t.filename || t.filename === "video.mp4" || t.filename === "audio.mp3" || !t.filename.includes("."))) {
          t.filename = path6.basename(s.path);
          this.store.upsert(t);
          this.emitTask(t);
        }
      } catch {
      }
    } catch (err) {
      if (isStale()) return;
      r.jobId = null;
      log4.warn(`Gagal memulai ${t.id}`, err);
      const kind = err.kind === "fatal" ? "fatal" : "transient";
      this.handleJobError(t, { code: "engine", message: err.message, kind });
    }
  }
  /** Lepaskan job engine dan timer retry, simpan file parsial. */
  async releaseJob(t) {
    const r = this.runtime(t.id);
    if (r.retryTimer) clearTimeout(r.retryTimer);
    r.retryTimer = null;
    r.nextRetryAt = null;
    const jobId = r.jobId;
    r.jobId = null;
    r.startSeq++;
    r.speed = 0;
    r.activeConnections = 0;
    if (jobId && jobId !== "pending") await this.engine.stopJob(jobId);
  }
  deletePartial(t) {
    const p = safeJoin(t.dir, t.filename);
    if (!p) return;
    unlinkQuiet(p);
    unlinkQuiet(`${p}.aria2`);
    if (usesYtDlp(t.url, t.headers)) deleteYtDlpPartials(t.dir, t.filename);
  }
  backupPath(t) {
    return path6.join(t.dir, `.downnux-${t.id}.bak`);
  }
  /** Kembalikan file lama setelah repair gagal. false = tidak ada yang perlu dipulihkan. */
  restoreBackup(t, reason) {
    const backup = this.backupPath(t);
    const p = safeJoin(t.dir, t.filename);
    if (!p || !fs6.existsSync(backup)) return false;
    this.deletePartial(t);
    try {
      fs6.renameSync(backup, p);
      t.totalBytes = t.completedBytes = fs6.statSync(p).size;
      t.error = { code: "repair", message: reason };
    } catch (err) {
      log4.error(`Gagal memulihkan ${backup}`, err);
      t.error = { code: "repair", message: `${reason} File lama masih tersimpan di ${backup}` };
      this.setStatus(t, "failed");
      return true;
    }
    this.setStatus(t, "completed");
    return true;
  }
  /** Unduhan ulang berhasil: hapus file lama, asalkan file barunya memang ada. */
  finishRepair(t) {
    const p = safeJoin(t.dir, t.filename);
    if (p && fs6.existsSync(p)) unlinkQuiet(this.backupPath(t));
  }
  fail(t, error) {
    if (!this.restoreBackup(t, `Perbaikan gagal, file lama dipulihkan: ${error.message}`)) {
      t.error = error;
      this.setStatus(t, "failed");
    }
    this.schedule();
  }
  async tick() {
    if (this.ticking) return;
    this.ticking = true;
    this.tickCount++;
    const persist = this.tickCount % PERSIST_EVERY_TICKS === 0;
    try {
      const pairs = [];
      for (const t of this.tasks.values()) {
        const j = this.runtime(t.id).jobId;
        if (j && j !== "pending") pairs.push([t, j]);
      }
      if (pairs.length > 0) {
        const statuses = await this.engine.statusMany(pairs.map(([, j]) => j));
        for (const [t, jobId] of pairs) {
          if (this.runtime(t.id).jobId !== jobId) continue;
          this.applyStatus(t, statuses.get(jobId) ?? null);
        }
      }
      if (persist) {
        for (const t of this.tasks.values()) {
          const r = this.runtime(t.id);
          if (r.dirty) {
            this.store.upsert(t);
            r.dirty = false;
          }
        }
      }
    } catch (err) {
      log4.warn("tick gagal", err);
    } finally {
      this.ticking = false;
    }
  }
  applyStatus(t, s) {
    const r = this.runtime(t.id);
    if (!s) {
      r.jobId = null;
      this.setStatus(t, "queued");
      this.schedule();
      return;
    }
    if (s.path && (!t.filename || t.filename === "video.mp4" || t.filename === "audio.mp3" || !t.filename.includes("."))) {
      t.filename = path6.basename(s.path);
      this.store.upsert(t);
    }
    if (s.totalBytes > 0) t.totalBytes = s.totalBytes;
    if (s.completedBytes > t.completedBytes && t.retryCount > 0) {
      t.retryCount = 0;
    }
    t.completedBytes = s.completedBytes;
    r.speed = s.speed;
    r.activeConnections = s.connections;
    r.dirty = true;
    const history = r.speedHistory || [];
    history.push(s.speed);
    if (history.length > 40) history.shift();
    r.speedHistory = history;
    r.isTorrent = s.isTorrent || t.url.startsWith("magnet:?") || t.url.endsWith(".torrent");
    if (s.uploadSpeed !== void 0) r.uploadSpeed = s.uploadSpeed;
    if (s.uploadBytes !== void 0) r.uploadBytes = s.uploadBytes;
    if (s.numSeeders !== void 0) r.numSeeders = s.numSeeders;
    if (s.pieceLength !== void 0) r.pieceLength = s.pieceLength;
    if (s.numPieces !== void 0) r.numPieces = s.numPieces;
    if (s.bitfield !== void 0) r.bitfield = s.bitfield;
    if (s.followedBy && s.followedBy[0] && (s.state === "complete" || s.state === "active")) {
      log4.info(`Magnet link metadata downloaded for ${t.id}, transitioning to payload GID ${s.followedBy[0]}`);
      r.jobId = s.followedBy[0];
      return;
    }
    switch (s.state) {
      case "active":
      case "waiting":
        if (t.status !== "downloading") this.setStatus(t, "downloading");
        else {
          t.updatedAt = Date.now();
          this.emitTask(t);
        }
        return;
      case "complete":
        r.jobId = null;
        r.speed = 0;
        r.activeConnections = 0;
        t.completedAt = Date.now();
        t.error = null;
        if (s.finalPath) t.filename = path6.basename(s.finalPath);
        if (t.totalBytes > 0) t.completedBytes = t.totalBytes;
        this.restartCounts.delete(t.id);
        this.finishRepair(t);
        this.setStatus(t, "completed");
        log4.info(`Selesai ${t.id} ${t.filename}`);
        this.notifyCompletion(t);
        this.schedule();
        return;
      case "error":
        r.jobId = null;
        this.handleJobError(t, s.error ?? { code: "unknown", message: "Error tidak dikenal", kind: "limited" });
        return;
      case "paused":
      case "removed":
        r.jobId = null;
        this.setStatus(t, "queued");
        this.schedule();
        return;
    }
  }
  handleJobError(t, e) {
    const r = this.runtime(t.id);
    r.speed = 0;
    r.activeConnections = 0;
    log4.warn(`Error ${t.id} [${e.kind}] ${e.code}: ${e.message}`);
    if (e.kind === "fatal") {
      this.fail(t, { code: e.code, message: e.message });
      return;
    }
    if (e.kind === "restart") {
      const n = (this.restartCounts.get(t.id) ?? 0) + 1;
      this.restartCounts.set(t.id, n);
      if (n > RESTART_MAX) {
        this.fail(t, { code: e.code, message: `${e.message} (gagal memulai ulang ${RESTART_MAX}x)` });
        return;
      }
      this.deletePartial(t);
      t.completedBytes = 0;
      this.setStatus(t, "queued");
      this.schedule();
      return;
    }
    t.retryCount++;
    if (e.kind === "limited" && t.retryCount > LIMITED_RETRY_MAX) {
      this.fail(t, { code: e.code, message: e.message });
      return;
    }
    const delay = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.min(t.retryCount - 1, 10));
    const jitter = Math.floor(Math.random() * 500);
    r.nextRetryAt = Date.now() + delay + jitter;
    t.error = { code: e.code, message: e.message };
    this.setStatus(t, "retrying");
    r.retryTimer = setTimeout(() => {
      r.retryTimer = null;
      if (t.status !== "retrying" || !this.tasks.has(t.id)) return;
      this.setStatus(t, "queued");
      this.schedule();
    }, delay + jitter);
    this.schedule();
  }
  onEngineRestarted() {
    log4.warn("Engine dinyalakan ulang; memulai ulang download aktif.");
    for (const t of this.tasks.values()) {
      const r = this.runtime(t.id);
      if (r.jobId) {
        r.startSeq++;
        r.jobId = null;
        this.setStatus(t, "queued");
      }
    }
    void this.engine.setGlobalSpeedLimit(this.settings.get().globalSpeedLimit).catch(() => {
    });
    this.schedule();
  }
  setStatus(t, status) {
    if (status !== "downloading" && status !== "retrying") {
      const r = this.runtime(t.id);
      r.speed = 0;
      r.activeConnections = 0;
    }
    t.status = status;
    t.updatedAt = Date.now();
    this.store.upsert(t);
    this.runtime(t.id).dirty = false;
    this.emitTask(t);
  }
  toPublic(t) {
    const r = this.runtime(t.id);
    return toPublicTask(t, {
      speed: r.speed,
      activeConnections: r.activeConnections,
      nextRetryAt: r.nextRetryAt,
      isTorrent: r.isTorrent,
      uploadSpeed: r.uploadSpeed,
      uploadBytes: r.uploadBytes,
      numSeeders: r.numSeeders,
      pieceLength: r.pieceLength,
      numPieces: r.numPieces,
      bitfield: r.bitfield,
      speedHistory: r.speedHistory
    });
  }
  emitTask(t) {
    this.emit("task", this.toPublic(t));
  }
  /** Dipanggil setelah pengaturan berubah. */
  onSettingsChanged() {
    const s = this.settings.get();
    const limit = s.speedLimiterEnabled ? s.speedLimitBytesPerSec || s.globalSpeedLimit : 0;
    void this.engine.setGlobalSpeedLimit(limit).catch(() => {
    });
    this.schedule();
  }
};
function usesYtDlp(url, headers) {
  return Boolean(headers?.media) || isMediaUrl(url);
}
function emptyRuntime() {
  return { jobId: null, startSeq: 0, speed: 0, activeConnections: 0, nextRetryAt: null, retryTimer: null, dirty: false };
}
function isFinal(s) {
  return s === "completed" || s === "failed" || s === "canceled";
}

// apps/daemon/src/server.ts
import fs7 from "node:fs";
import http from "node:http";
import net2 from "node:net";
import os5 from "node:os";
import path7 from "node:path";

// node_modules/.pnpm/ws@8.22.2/node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// apps/daemon/src/access.ts
var GUI_ORIGINS = /* @__PURE__ */ new Set([
  "tauri://localhost",
  // Tauri di macOS/Linux
  "http://tauri.localhost",
  // Tauri di Windows
  "https://tauri.localhost",
  "http://localhost:1420",
  // serve-gui.mjs dan `vite dev`
  "http://127.0.0.1:1420"
]);
function classifyOrigin(origin) {
  if (origin === void 0) return "full";
  if (GUI_ORIGINS.has(origin)) return "full";
  if (origin === `chrome-extension://${CHROME_EXTENSION_ID}`) return "extension";
  if (/^moz-extension:\/\/[0-9a-f-]+$/i.test(origin)) return "extension";
  return "denied";
}
function isLoopbackHost(host) {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host ?? "");
}
function denyReason(access, method, params) {
  if (access === "full") return null;
  if (access === "denied" || !EXTENSION_METHODS.includes(method)) return `Method tidak diizinkan: ${method}`;
  if (method === "task.add" && params && typeof params === "object" && "dir" in params) {
    return "Ekstensi tidak boleh menentukan folder tujuan";
  }
  return null;
}

// apps/daemon/src/server.ts
var log5 = logger("ipc");
var MAX_LINE = 1024 * 1024;
var MAX_HTTP_BODY = 32 * 1024 * 1024;
var DEFAULT_HTTP_PORT = process.env.DOWNNUX_PORT ? Number(process.env.DOWNNUX_PORT) : process.env.UNDUH_HOME ? 0 : 44990;
function detectFriendlyOsName() {
  const plat = os5.platform();
  if (plat === "win32") {
    const parts = os5.release().split(".");
    const build2 = Number(parts[2] || 0);
    return build2 >= 22e3 ? "Windows 11" : "Windows 10";
  }
  if (plat === "darwin") {
    return "macOS";
  }
  let osName = os5.type();
  if (osName === "Linux") {
    try {
      const rel = fs7.readFileSync("/etc/os-release", "utf8");
      const m = rel.match(/^NAME="?([^"\n]+)"?/m);
      if (m?.[1]) osName = m[1];
    } catch {
    }
  }
  return osName;
}
async function assertSocketFree(socketPath) {
  if (process.platform === "win32") {
    if (DEFAULT_HTTP_PORT && await isAlive({ port: DEFAULT_HTTP_PORT, host: "127.0.0.1" })) {
      throw new Error(`Daemon lain sudah berjalan di port ${DEFAULT_HTTP_PORT}`);
    }
    return;
  }
  if (fs7.existsSync(socketPath) && await isAlive(socketPath)) {
    throw new Error(`Daemon lain sudah berjalan di ${socketPath}`);
  }
}
var IpcServer = class {
  constructor(socketPath, handler, getHealth, httpPort = DEFAULT_HTTP_PORT) {
    this.socketPath = socketPath;
    this.handler = handler;
    this.getHealth = getHealth;
    this.httpPort = httpPort;
  }
  socketPath;
  handler;
  getHealth;
  httpPort;
  server = null;
  httpServer = null;
  wss = null;
  subscribers = /* @__PURE__ */ new Set();
  wsClients = /* @__PURE__ */ new Set();
  /** Port HTTP yang benar-benar dipakai (berguna saat httpPort = 0). */
  boundHttpPort() {
    const addr = this.httpServer?.address();
    return addr && typeof addr === "object" ? addr.port : null;
  }
  async listen() {
    if (process.platform !== "win32") {
      try {
        fs7.mkdirSync(path7.dirname(this.socketPath), { recursive: true, mode: 448 });
        if (fs7.existsSync(this.socketPath)) {
          if (await isAlive(this.socketPath)) {
            throw new Error(`Daemon lain sudah berjalan di ${this.socketPath}`);
          }
          fs7.unlinkSync(this.socketPath);
        }
        const server = net2.createServer((sock) => this.onConnection(sock));
        await new Promise((resolve, reject) => {
          server.once("error", reject);
          server.listen(this.socketPath, () => resolve());
        });
        try {
          fs7.chmodSync(this.socketPath, 384);
        } catch {
        }
        this.server = server;
        log5.info(`Mendengarkan Unix socket di ${this.socketPath}`);
      } catch (err) {
        log5.warn("Tidak dapat mengaktifkan Unix domain socket, beralih ke HTTP/WebSocket:", err);
      }
    }
    const httpServer = http.createServer((req, res) => {
      const origin = req.headers.origin;
      const access = classifyOrigin(origin);
      res.setHeader("Vary", "Origin");
      if (access === "denied" || !isLoopbackHost(req.headers.host)) {
        sendError(res, 403, { code: "FORBIDDEN", message: "Origin tidak diizinkan" });
        return;
      }
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Access-Control-Allow-Private-Network", "true");
      }
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }
      const health = this.getHealth?.() ?? { daemonReady: true, engineReady: true, engineError: null };
      if (req.url === "/api/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            ok: true,
            ...health,
            platform: os5.platform()
          })
        );
        return;
      }
      if (req.url === "/api/sysinfo") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            os: detectFriendlyOsName(),
            platform: os5.platform(),
            release: os5.release(),
            engineReady: health.engineReady,
            engineError: health.engineError
          })
        );
        return;
      }
      if (req.method === "POST" && req.url === "/api/rpc") {
        if (!/^application\/json\s*(;|$)/i.test(req.headers["content-type"] ?? "")) {
          sendError(res, 415, { code: "BAD_REQUEST", message: "Content-Type harus application/json" });
          return;
        }
        const chunks = [];
        let size = 0;
        req.on("data", (chunk) => {
          size += chunk.length;
          if (size > MAX_HTTP_BODY) {
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on("end", async () => {
          try {
            const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
            if (typeof parsed?.method !== "string" || !isMethod(parsed.method)) {
              sendError(res, 400, { code: "UNKNOWN_METHOD", message: "Method unknown" });
              return;
            }
            const denied = denyReason(access, parsed.method, parsed.params);
            if (denied) {
              sendError(res, 403, { code: "FORBIDDEN", message: denied });
              return;
            }
            const schema = MethodParams[parsed.method];
            const params = schema ? schema.parse(parsed.params ?? {}) : parsed.params ?? {};
            const result = await this.handler(parsed.method, params);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ result }));
          } catch (err) {
            sendError(res, 400, toRpcError(err));
          }
        });
        return;
      }
      res.writeHead(404);
      res.end("Not Found");
    });
    const wss = new import_websocket_server.default({
      server: httpServer,
      maxPayload: MAX_HTTP_BODY,
      verifyClient: ({ req }) => classifyOrigin(req.headers.origin) !== "denied" && isLoopbackHost(req.headers.host)
    });
    wss.on("error", (e) => {
      log5.warn("WebSocketServer error:", e.message);
    });
    wss.on("connection", (ws, upgradeReq) => {
      const access = classifyOrigin(upgradeReq.headers.origin);
      this.wsClients.add(ws);
      ws.on("close", () => this.wsClients.delete(ws));
      ws.on("message", async (data) => {
        try {
          const req = JSON.parse(data.toString());
          if (typeof req.method === "string" && isMethod(req.method)) {
            const denied = denyReason(access, req.method, req.params);
            if (denied) {
              ws.send(JSON.stringify({ id: req.id, error: { code: "FORBIDDEN", message: denied } }));
              return;
            }
            const params = MethodParams[req.method].parse(req.params ?? {});
            const result = await this.handler(req.method, params);
            ws.send(JSON.stringify({ id: req.id, result }));
          }
        } catch (err) {
          ws.send(JSON.stringify({ error: toRpcError(err) }));
        }
      });
    });
    await new Promise((resolve) => {
      httpServer.listen(this.httpPort, "127.0.0.1", () => {
        log5.info(`Mendengarkan Localhost HTTP/WS di 127.0.0.1:${this.httpPort}`);
        resolve();
      });
      httpServer.on("error", (e) => {
        log5.warn(`Gagal membuka HTTP/WS di port ${this.httpPort}: ${e.message}`);
        resolve();
      });
    });
    this.httpServer = httpServer;
    this.wss = wss;
  }
  broadcast(ev) {
    const line = JSON.stringify(ev) + "\n";
    for (const s of this.subscribers) {
      if (!s.destroyed) s.write(line);
    }
    const jsonStr = JSON.stringify(ev);
    for (const ws of this.wsClients) {
      if (ws.readyState === import_websocket.default.OPEN) {
        ws.send(jsonStr);
      }
    }
  }
  async close() {
    for (const s of this.subscribers) s.destroy();
    this.subscribers.clear();
    for (const ws of this.wsClients) ws.close();
    this.wsClients.clear();
    if (this.wss) this.wss.close();
    if (this.httpServer) {
      await new Promise((r) => this.httpServer.close(() => r()));
    }
    const srv = this.server;
    this.server = null;
    if (srv) await new Promise((r) => srv.close(() => r()));
    try {
      fs7.unlinkSync(this.socketPath);
    } catch {
    }
  }
  onConnection(sock) {
    sock.setEncoding("utf8");
    let buf = "";
    sock.on("data", (chunk) => {
      buf += chunk;
      if (buf.length > MAX_LINE && buf.indexOf("\n") < 0) {
        sock.destroy();
        return;
      }
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) void this.onLine(sock, line);
      }
    });
    sock.on("close", () => this.subscribers.delete(sock));
    sock.on("error", () => this.subscribers.delete(sock));
  }
  async onLine(sock, line) {
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      return this.reply(sock, null, void 0, { code: "BAD_REQUEST", message: "JSON tidak valid" });
    }
    const id = req.id ?? null;
    if (typeof req.method !== "string" || !isMethod(req.method)) {
      return this.reply(sock, id, void 0, { code: "UNKNOWN_METHOD", message: `Method tidak dikenal: ${req.method}` });
    }
    try {
      const params = MethodParams[req.method].parse(req.params ?? {});
      if (req.method === "subscribe") {
        this.subscribers.add(sock);
        return this.reply(sock, id, { ok: true });
      }
      const result = await this.handler(req.method, params);
      this.reply(sock, id, result);
    } catch (err) {
      this.reply(sock, id, void 0, toRpcError(err));
    }
  }
  reply(sock, id, result, error) {
    if (sock.destroyed) return;
    sock.write(JSON.stringify(error ? { id, error } : { id, result }) + "\n");
  }
};
function sendError(res, status, error) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error }));
}
function toRpcError(err) {
  if (err instanceof ZodError) {
    return { code: "BAD_REQUEST", message: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  if (err instanceof ManagerError) return { code: err.code, message: err.message };
  log5.error("Error tak terduga saat memproses request", err);
  return { code: "INTERNAL", message: err?.message ?? String(err) };
}
function isAlive(target) {
  return new Promise((resolve) => {
    const s = typeof target === "string" ? net2.createConnection(target) : net2.createConnection(target);
    s.once("connect", () => {
      s.destroy();
      resolve(true);
    });
    s.once("error", () => resolve(false));
  });
}

// apps/daemon/src/settings.ts
import fs8 from "node:fs";
import path8 from "node:path";
var log6 = logger("settings");
var SettingsStore = class {
  current;
  file;
  constructor(configDir) {
    this.file = path8.join(configDir, "settings.json");
    this.current = this.load();
  }
  get() {
    return this.current;
  }
  /** Folder unduhan efektif (pengaturan atau folder Download XDG). */
  downloadDir() {
    return this.current.downloadDir || getUserDownloadDir();
  }
  update(patch) {
    const next = Settings.parse({ ...this.current, ...patch });
    if (next.downloadDir && !path8.isAbsolute(next.downloadDir)) {
      throw new Error("downloadDir harus path absolut");
    }
    this.current = next;
    this.save();
    return next;
  }
  load() {
    try {
      const raw = JSON.parse(fs8.readFileSync(this.file, "utf8"));
      return Settings.parse(raw);
    } catch (err) {
      if (err.code !== "ENOENT") {
        log6.warn(`settings.json tidak valid, memakai default: ${err.message}`);
      }
      return Settings.parse({});
    }
  }
  save() {
    fs8.mkdirSync(path8.dirname(this.file), { recursive: true, mode: 448 });
    const tmp = `${this.file}.tmp`;
    fs8.writeFileSync(tmp, JSON.stringify(this.current, null, 2) + "\n", { mode: 384 });
    fs8.renameSync(tmp, this.file);
  }
};

// apps/daemon/src/scheduler.ts
import fs9 from "node:fs";
import path9 from "node:path";
import { spawn as spawn4 } from "node:child_process";
var log7 = logger("scheduler");
var SchedulerStore = class {
  current;
  file;
  constructor(configDir) {
    this.file = path9.join(configDir, "scheduler.json");
    this.current = this.load();
  }
  get() {
    return this.current;
  }
  update(patch) {
    const next = ScheduleConfig.parse({ ...this.current, ...patch });
    this.current = next;
    this.save();
    return next;
  }
  load() {
    try {
      const raw = JSON.parse(fs9.readFileSync(this.file, "utf8"));
      return ScheduleConfig.parse(raw);
    } catch {
      return ScheduleConfig.parse({});
    }
  }
  save() {
    fs9.mkdirSync(path9.dirname(this.file), { recursive: true, mode: 448 });
    const tmp = `${this.file}.tmp`;
    fs9.writeFileSync(tmp, JSON.stringify(this.current, null, 2) + "\n", { mode: 384 });
    fs9.renameSync(tmp, this.file);
  }
};
function isInWindow(cfg, now) {
  const minutes = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const current = now.getHours() * 60 + now.getMinutes();
  const today = cfg.daysOfWeek.includes(now.getDay());
  const start = minutes(cfg.startTime);
  if (!cfg.stopTime) return today && current >= start;
  const stop = minutes(cfg.stopTime);
  if (start <= stop) return today && current >= start && current < stop;
  const yesterday = cfg.daysOfWeek.includes((now.getDay() + 6) % 7);
  return today && current >= start || yesterday && current < stop;
}
var RUNNING = /* @__PURE__ */ new Set(["queued", "downloading", "retrying", "merging"]);
var SchedulerEngine = class {
  constructor(store, manager, runFinishAction) {
    this.store = store;
    this.manager = manager;
    this.runFinishAction = runFinishAction;
    this.start();
  }
  store;
  manager;
  runFinishAction;
  timer = null;
  inWindow = false;
  /** Ada unduhan yang berjalan pada jadwal ini. Tanpa ini aksi pasca-selesai tidak boleh jalan. */
  sawWork = false;
  /** Dijalankan oleh scheduler, jadi dijeda lagi saat jam jadwal berakhir. */
  started = /* @__PURE__ */ new Set();
  /** Dijeda pengguna selama jadwal berjalan, jadi tidak dilanjutkan sampai jadwal berikutnya. */
  held = /* @__PURE__ */ new Set();
  start() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => void this.tick(), 15e3);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
  async runNow() {
    this.held.clear();
    await this.processQueue();
    return { ok: true };
  }
  onUserPause(ids) {
    for (const id of ids) {
      this.started.delete(id);
      if (this.inWindow) this.held.add(id);
    }
  }
  onUserResume(ids) {
    for (const id of ids) {
      this.held.delete(id);
      this.started.delete(id);
    }
  }
  async tick(now = /* @__PURE__ */ new Date()) {
    const cfg = this.store.get();
    if (cfg.enabled && isInWindow(cfg, now)) {
      this.inWindow = true;
      await this.processQueue();
      return;
    }
    const toPause = cfg.enabled && this.inWindow ? [...this.started] : [];
    this.inWindow = false;
    this.sawWork = false;
    this.started.clear();
    this.held.clear();
    if (toPause.length > 0) await this.pauseRunning(toPause);
  }
  async pauseRunning(ids) {
    const running = new Set(this.manager.list().filter((t) => RUNNING.has(t.status)).map((t) => t.id));
    for (const id of ids) {
      if (!running.has(id)) continue;
      try {
        await this.manager.pause(id);
        log7.info(`Jam jadwal berakhir, menjeda ${id}`);
      } catch (err) {
        log7.warn(`Scheduler gagal menjeda ${id}:`, err);
      }
    }
  }
  async processQueue() {
    const cfg = this.store.get();
    const tasks = this.manager.list();
    const running = tasks.filter((t) => RUNNING.has(t.status)).length;
    const waiting = tasks.filter((t) => t.status === "paused" && !this.held.has(t.id));
    if (running > 0 || waiting.length > 0) {
      this.sawWork = true;
      for (const task of waiting.slice(0, Math.max(0, cfg.maxSimultaneous - running))) {
        log7.info(`Scheduler mengaktifkan unduhan: ${task.filename || task.url}`);
        try {
          this.manager.resume(task.id);
          this.started.add(task.id);
        } catch (err) {
          log7.warn(`Scheduler gagal melanjutkan ${task.id}:`, err);
        }
      }
      return;
    }
    if (this.sawWork) {
      this.sawWork = false;
      if (this.runFinishAction) this.runFinishAction(cfg.onFinishAction);
      else await this.handleOnFinish(cfg.onFinishAction);
    }
  }
  async handleOnFinish(action) {
    if (action === "none") return;
    log7.info(`Semua antrean unduhan selesai. Menjalankan aksi pasca-selesai: ${action}`);
    let bin = "";
    let args = [];
    if (process.platform === "win32") {
      if (action === "sleep") {
        bin = "rundll32.exe";
        args = ["powrprof.dll,SetSuspendState", "0,1,0"];
      } else if (action === "shutdown") {
        bin = "shutdown.exe";
        args = ["/s", "/t", "10"];
      }
    } else if (process.platform === "darwin") {
      if (action === "sleep") {
        bin = "pmset";
        args = ["sleepnow"];
      } else if (action === "shutdown") {
        bin = "osascript";
        args = ["-e", 'tell app "System Events" to shut down'];
      }
    } else {
      if (action === "sleep") {
        bin = "systemctl";
        args = ["suspend"];
      } else if (action === "shutdown") {
        bin = "systemctl";
        args = ["poweroff"];
      }
    }
    if (bin) {
      const child = spawn4(bin, args, { stdio: "ignore", detached: true, windowsHide: true });
      child.on("error", (err) => log7.warn(`Gagal menjalankan ${action}:`, err.message));
      child.unref();
    }
  }
};

// apps/daemon/src/probe.ts
import { execFile as execFile3 } from "node:child_process";
import fs10 from "node:fs";
import os6 from "node:os";
import path10 from "node:path";
import { promisify as promisify3 } from "node:util";
var execFileAsync3 = promisify3(execFile3);
var log8 = logger("probe");
function estimateFormatBytes(fmt, duration) {
  if (fmt.filesize && fmt.filesize > 0) return fmt.filesize;
  if (fmt.filesize_approx && fmt.filesize_approx > 0) return fmt.filesize_approx;
  const bitrateKbps = fmt.tbr || (fmt.vbr || 0) + (fmt.abr || 0);
  if (bitrateKbps > 0 && duration > 0) {
    return Math.round(bitrateKbps * 1e3 / 8 * duration);
  }
  return 0;
}
function hasExplicitSize(fmt) {
  return fmt.filesize && fmt.filesize > 0 || fmt.filesize_approx && fmt.filesize_approx > 0 ? 1 : 0;
}
function pickBestAudioBytes(formats, duration) {
  const audioOnly = formats.filter(
    (f) => (!f.vcodec || f.vcodec === "none") && f.acodec && f.acodec !== "none"
  );
  if (audioOnly.length === 0) return 0;
  audioOnly.sort((a, b) => {
    const aMp4a = a.acodec?.startsWith("mp4a") ? 1 : 0;
    const bMp4a = b.acodec?.startsWith("mp4a") ? 1 : 0;
    if (bMp4a !== aMp4a) return bMp4a - aMp4a;
    const aNonDrc = a.format_id?.includes("-drc") ? 0 : 1;
    const bNonDrc = b.format_id?.includes("-drc") ? 0 : 1;
    if (bNonDrc !== aNonDrc) return bNonDrc - aNonDrc;
    const sizeDiff = estimateFormatBytes(b, duration) - estimateFormatBytes(a, duration);
    if (sizeDiff !== 0) return sizeDiff;
    return (b.abr || b.tbr || 0) - (a.abr || a.tbr || 0);
  });
  return estimateFormatBytes(audioOnly[0], duration);
}
function pickVideoBytes(formats, duration, bestAudioBytes, maxHeight) {
  const videoFormats = formats.filter(
    (f) => f.vcodec && f.vcodec !== "none" && f.vcodec !== "images" && f.ext !== "mhtml" && ((f.height ?? 0) > 0 || (f.width ?? 0) > 0)
  );
  if (videoFormats.length === 0) return 0;
  let pool = videoFormats;
  if (maxHeight) {
    const withinCap = videoFormats.filter((f) => (f.height ?? 0) > 0 && (f.height ?? 0) <= maxHeight);
    if (withinCap.length > 0) {
      pool = withinCap;
    }
  }
  const avcPool = pool.filter((f) => f.vcodec?.startsWith("avc"));
  const candidates = avcPool.length > 0 ? avcPool : pool;
  candidates.sort((a, b) => {
    const heightDiff = (b.height ?? 0) - (a.height ?? 0);
    if (heightDiff !== 0) return heightDiff;
    const sizeFlagDiff = hasExplicitSize(b) - hasExplicitSize(a);
    if (sizeFlagDiff !== 0) return sizeFlagDiff;
    return estimateFormatBytes(b, duration) - estimateFormatBytes(a, duration);
  });
  const chosen = candidates[0];
  const videoBytes = estimateFormatBytes(chosen, duration);
  if (videoBytes <= 0) return 0;
  const needsAudioMerge = !chosen.acodec || chosen.acodec === "none";
  return needsAudioMerge ? videoBytes + bestAudioBytes : videoBytes;
}
function computeMediaSizes(info) {
  const duration = Number(info.duration) > 0 ? Number(info.duration) : 0;
  const formats = Array.isArray(info.formats) ? info.formats : [];
  const bestAudioBytes = pickBestAudioBytes(formats, duration);
  const fallbackBytes = Number(info.filesize || info.filesize_approx || 0);
  const videoBest = pickVideoBytes(formats, duration, bestAudioBytes) || fallbackBytes;
  const video1080 = pickVideoBytes(formats, duration, bestAudioBytes, 1080) || videoBest;
  const video720 = pickVideoBytes(formats, duration, bestAudioBytes, 720) || videoBest;
  const video480 = pickVideoBytes(formats, duration, bestAudioBytes, 480) || videoBest;
  const estimateMp3 = (kbps) => {
    if (duration > 0) {
      return Math.round(kbps * 1e3 / 8 * duration);
    }
    return bestAudioBytes || fallbackBytes;
  };
  return {
    duration,
    defaultSize: videoBest,
    mediaSizes: {
      video: {
        best: videoBest,
        "1080": video1080,
        "720": video720,
        "480": video480
      },
      audio: {
        "320": estimateMp3(320),
        "192": estimateMp3(192),
        "128": estimateMp3(128)
      }
    }
  };
}
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "Unknown size";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(1)} ${units[idx]}`.replace(".0 ", " ");
}
function detectCategory(filename, contentType = "") {
  const ext = path10.extname(filename).toLowerCase().replace(/^\./, "");
  const ct = contentType.toLowerCase();
  if (ct.startsWith("video/") || ["mp4", "mkv", "webm", "avi", "mov", "flv", "ts", "m4v"].includes(ext)) {
    return "video";
  }
  if (ct.startsWith("audio/") || ["mp3", "flac", "wav", "m4a", "aac", "ogg", "opus", "wma"].includes(ext)) {
    return "music";
  }
  if (["pdf", "doc", "docx", "epub", "txt", "odt", "rtf", "ppt", "pptx", "xls", "xlsx"].includes(ext) || ct.includes("pdf") || ct.includes("document") || ct.includes("sheet")) {
    return "documents";
  }
  if (["zip", "tar", "gz", "7z", "rar", "bz2", "xz", "tgz"].includes(ext) || ct.includes("zip") || ct.includes("compressed") || ct.includes("tar")) {
    return "compressed";
  }
  if (["deb", "rpm", "exe", "msi", "iso", "appimage", "apk", "dmg", "pkg"].includes(ext)) {
    return "programs";
  }
  return "all";
}
function parseFilenameFromHeader(header) {
  if (!header) return null;
  const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;\s]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
    }
  }
  const match = header.match(/filename\s*=\s*(?:"([^"]+)"|'([^']+)'|([^;\s]+))/i);
  if (match) {
    return match[1] || match[2] || match[3] || null;
  }
  return null;
}
async function probeUrl(url, baseDownloadDir, customHeaders, categoryDirs) {
  if (url.startsWith("magnet:?")) {
    const dnMatch = url.match(/[?&]dn=([^&]+)/i);
    const xtMatch = url.match(/[?&]xt=urn:btih:([^&]+)/i);
    const dnStr = dnMatch?.[1];
    const xtStr = xtMatch?.[1];
    const name = dnStr ? decodeURIComponent(dnStr.replace(/\+/g, " ")) : xtStr ? `torrent-${xtStr.slice(0, 8)}` : "torrent-download";
    return {
      url,
      filename: name,
      size: 0,
      formattedSize: "P2P Swarm",
      resumeSupported: true,
      category: "compressed",
      contentType: "application/x-bittorrent",
      isMedia: false,
      defaultDir: baseDownloadDir
    };
  }
  if (isSpotifyUrl(url)) {
    const customMusicDir = categoryDirs?.music;
    const musicDir = customMusicDir && customMusicDir.trim() ? customMusicDir : path10.join(baseDownloadDir, "Music");
    try {
      const resolved = await resolveSpotifyUrl(url);
      if (!resolved.supported) {
        return {
          url,
          filename: resolved.collection.name ? `${resolved.collection.name.replace(/[\/\\?%*:|"<>]/g, "_").trim()}.mp3` : "spotify-audio.mp3",
          size: 0,
          formattedSize: "Playlist / Album",
          resumeSupported: false,
          category: "music",
          contentType: "audio/mpeg",
          isMedia: true,
          audioOnly: true,
          sourceHint: "Spotify Collection",
          warning: resolved.reason,
          defaultDir: musicDir
        };
      }
      const track = resolved.track;
      const cleanName = track.displayName.replace(/[\/\\?%*:|"<>]/g, "_").trim();
      const durationSec = track.durationMs > 0 ? Math.round(track.durationMs / 1e3) : 0;
      const durationStr = formatDuration(track.durationMs);
      const estMp3 = (kbps) => durationSec > 0 ? Math.round(kbps * 1e3 / 8 * durationSec) : 0;
      const est320 = estMp3(320);
      const formattedSize = durationStr ? `${durationStr}${est320 > 0 ? ` (~${formatBytes(est320)})` : ""}` : "Spotify Audio";
      return {
        url,
        filename: `${cleanName}.mp3`,
        size: est320,
        formattedSize,
        resumeSupported: true,
        category: "music",
        contentType: "audio/mpeg",
        isMedia: true,
        audioOnly: true,
        sourceHint: "Spotify Metadata -> YouTube Audio (MP3)",
        defaultDir: musicDir,
        audioDefaultDir: musicDir,
        duration: durationSec || void 0,
        mediaSizes: durationSec > 0 ? {
          audio: {
            "320": est320,
            "192": estMp3(192),
            "128": estMp3(128)
          }
        } : void 0
      };
    } catch (err) {
      log8.warn("Spotify probe error:", err);
      return {
        url,
        filename: "spotify-audio.mp3",
        size: 0,
        formattedSize: "Spotify Audio",
        resumeSupported: true,
        category: "music",
        contentType: "audio/mpeg",
        isMedia: true,
        audioOnly: true,
        warning: err.message,
        defaultDir: musicDir
      };
    }
  }
  const isMedia = isMediaUrl(url);
  const audioOnly = isAudioOnlySite(url);
  if (isMedia) {
    const isWin = process.platform === "win32";
    const ytdlpExe = isWin ? "yt-dlp.exe" : "yt-dlp";
    const binDir = process.env.DOWNNUX_BIN_DIR;
    const home = os6.homedir();
    const candidatePaths = [
      binDir ? path10.join(binDir, ytdlpExe) : void 0,
      path10.join(path10.dirname(process.execPath), "bin", ytdlpExe),
      path10.join(path10.dirname(process.execPath), ytdlpExe),
      path10.join(process.cwd(), "bin", ytdlpExe),
      path10.join(home, ".local/bin", ytdlpExe),
      "/usr/local/bin/yt-dlp",
      "/usr/bin/yt-dlp",
      "/opt/homebrew/bin/yt-dlp",
      ...(process.env.PATH ?? "").split(path10.delimiter).map((d) => d && path10.join(d, ytdlpExe))
    ];
    let ytDlpPath = ytdlpExe;
    for (const c of candidatePaths) {
      if (c && fs10.existsSync(c)) {
        ytDlpPath = c;
        break;
      }
    }
    const customVideoDir = categoryDirs?.video;
    const customMusicDir = categoryDirs?.music;
    const audioDefaultDir = customMusicDir && customMusicDir.trim() ? customMusicDir : path10.join(baseDownloadDir, "Music");
    const targetDir = audioOnly ? audioDefaultDir : customVideoDir && customVideoDir.trim() ? customVideoDir : path10.join(baseDownloadDir, "Video");
    try {
      const { stdout } = await execFileAsync3(
        ytDlpPath,
        [
          "--js-runtimes",
          `node:${process.execPath}`,
          "-J",
          "--no-playlist",
          "--no-warnings",
          "--encoding",
          "utf-8",
          url
        ],
        { encoding: "utf8", timeout: 15e3, maxBuffer: 16 * 1024 * 1024, windowsHide: true }
      );
      const parsed = JSON.parse(stdout);
      const info = parsed.entries && parsed.entries.length > 0 && !parsed.formats ? parsed.entries[0] : parsed;
      const title = info.title?.trim() || (audioOnly ? "audio" : "video");
      const cleanTitle = title.replace(/[\/\\?%*:|"<>]/g, "_").trim() || (audioOnly ? "audio" : "video");
      const filename2 = `${cleanTitle}.${audioOnly ? "mp3" : "mp4"}`;
      const { duration, mediaSizes, defaultSize } = computeMediaSizes(info);
      const effectiveSize = audioOnly ? mediaSizes.audio?.["320"] || defaultSize : defaultSize;
      return {
        url,
        filename: filename2,
        size: effectiveSize,
        formattedSize: effectiveSize > 0 ? formatBytes(effectiveSize) : "Unknown size (stream)",
        resumeSupported: true,
        category: audioOnly ? "music" : "video",
        contentType: audioOnly ? "audio/mpeg" : "video/mp4",
        isMedia: true,
        audioOnly,
        defaultDir: targetDir,
        audioDefaultDir,
        duration,
        mediaSizes
      };
    } catch (err) {
      log8.warn("yt-dlp probe error:", err);
      return {
        url,
        filename: audioOnly ? "audio.mp3" : "video.mp4",
        size: 0,
        formattedSize: "Unknown size (stream)",
        resumeSupported: true,
        category: audioOnly ? "music" : "video",
        contentType: audioOnly ? "audio/mpeg" : "video/mp4",
        isMedia: true,
        audioOnly,
        defaultDir: targetDir,
        audioDefaultDir,
        warning: describeYtDlpError(String(err.stderr ?? "")) || void 0
      };
    }
  }
  let defaultReferer = "";
  try {
    defaultReferer = new URL(url).origin + "/";
  } catch {
  }
  const reqHeaders = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Referer": defaultReferer,
    ...customHeaders || {}
  };
  let size = 0;
  let filename = "";
  let contentType = "";
  let resumeSupported = false;
  try {
    let res = await fetch(url, {
      method: "HEAD",
      headers: reqHeaders,
      redirect: "follow"
    });
    if (!res.ok || res.status === 405) {
      res = await fetch(url, {
        method: "GET",
        headers: { ...reqHeaders, Range: "bytes=0-0" },
        redirect: "follow"
      });
    }
    if (res.ok || res.status === 206) {
      contentType = res.headers.get("content-type") || "";
      const lenHeader = res.headers.get("content-length");
      const rangeHeader = res.headers.get("content-range");
      const acceptRanges = res.headers.get("accept-ranges");
      if (rangeHeader) {
        const match = rangeHeader.match(/\/(\d+)$/);
        if (match) size = Number(match[1]);
        resumeSupported = true;
      } else if (lenHeader) {
        size = Number(lenHeader);
      }
      if (acceptRanges === "bytes" || res.status === 206) {
        resumeSupported = true;
      }
      const disposition = res.headers.get("content-disposition");
      const parsedName = parseFilenameFromHeader(disposition);
      if (parsedName) {
        filename = parsedName;
      }
    }
  } catch (err) {
    log8.warn("Direct probe failed:", err);
  }
  if (!filename) {
    try {
      const u = new URL(url);
      const last = u.pathname.split("/").filter(Boolean).pop();
      if (last) {
        filename = decodeURIComponent(last).split("?")[0] || "download.bin";
      }
    } catch {
    }
  }
  if (!filename) {
    filename = "download.bin";
  }
  const category = detectCategory(filename, contentType);
  let subDirName = "";
  switch (category) {
    case "video":
      subDirName = "Video";
      break;
    case "music":
      subDirName = "Music";
      break;
    case "documents":
      subDirName = "Documents";
      break;
    case "compressed":
      subDirName = "Compressed";
      break;
    case "programs":
      subDirName = "Programs";
      break;
    default:
      subDirName = "";
      break;
  }
  const customDir = categoryDirs?.[category];
  const defaultDir = customDir && customDir.trim() ? customDir : subDirName ? path10.join(baseDownloadDir, subDirName) : baseDownloadDir;
  return {
    url,
    filename,
    size,
    formattedSize: formatBytes(size),
    resumeSupported,
    category,
    contentType,
    isMedia: false,
    defaultDir
  };
}

// apps/daemon/src/main.ts
var execFileAsync4 = promisify4(execFile4);
var log9 = logger("daemon");
var VERSION = "0.0.8";
try {
  const pkgUrl = new URL("../package.json", import.meta.url);
  if (fs11.existsSync(pkgUrl)) {
    VERSION = JSON.parse(fs11.readFileSync(pkgUrl, "utf8")).version || "0.0.8";
  }
} catch {
}
async function main() {
  const paths = getAppPaths();
  for (const d of [paths.configDir, paths.dataDir, paths.stateDir, paths.runtimeDir, paths.logDir]) {
    ensurePrivateDir(d);
  }
  const settings = new SettingsStore(paths.configDir);
  const store = new TaskStore(paths.dbPath);
  const aria2 = new Aria2Engine({
    binary: settings.get().aria2Path || void 0,
    logDir: paths.logDir,
    pidFile: path11.join(paths.runtimeDir, "aria2.pid")
  });
  const engine = new HybridEngine(aria2);
  const manager = new DownloadManager(store, engine, settings);
  const schedulerStore = new SchedulerStore(paths.configDir);
  const schedulerEngine = new SchedulerEngine(schedulerStore, manager);
  let shuttingDown = false;
  const shutdown = async (reason, pauseAll = false) => {
    if (shuttingDown) return;
    shuttingDown = true;
    log9.info(`Berhenti (${reason})...`);
    try {
      schedulerEngine.stop();
      if (pauseAll) await manager.pauseAll();
      await manager.shutdown();
      await server.close();
      await engine.stop();
      store.close();
    } catch (err) {
      log9.error("Error saat berhenti", err);
    }
    process.exit(0);
  };
  const handlers = {
    ping: () => ({
      version: VERSION,
      protocol: PROTOCOL_VERSION,
      pid: process.pid,
      engine: { name: engine.name, version: engine.version() }
    }),
    "task.add": (p) => manager.add(p),
    "task.list": () => manager.list(),
    "task.get": (p) => manager.get(p.id),
    "task.pause": (p) => {
      schedulerEngine.onUserPause([p.id]);
      return manager.pause(p.id);
    },
    "task.resume": (p) => {
      schedulerEngine.onUserResume([p.id]);
      return manager.resume(p.id);
    },
    "task.cancel": (p) => manager.cancel(p.id, p.keepPartial),
    "task.remove": async (p) => {
      await manager.remove(p.id, p.deleteFile);
      return { ok: true };
    },
    "task.pauseAll": async () => {
      schedulerEngine.onUserPause(manager.list().map((t) => t.id));
      return { count: await manager.pauseAll() };
    },
    "task.resumeAll": () => {
      schedulerEngine.onUserResume(manager.list().map((t) => t.id));
      return { count: manager.resumeAll() };
    },
    "task.openFolder": (p) => manager.openFolder(p.id),
    "task.openFile": (p) => manager.openFile(p.id),
    "task.repair": (p) => manager.repair(p.id),
    "task.probe": (p) => probeUrl(p.url, settings.downloadDir(), p.headers, settings.get().categoryDirs),
    "dialog.selectFolder": async () => {
      try {
        if (process.platform === "win32") {
          const psCmd = `Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; if($f.ShowDialog() -eq 'OK'){ $f.SelectedPath }`;
          const { stdout: stdout2 } = await execFileAsync4("powershell", ["-NoProfile", "-Command", psCmd], {
            windowsHide: true
          });
          const chosen2 = stdout2.trim();
          return { ok: Boolean(chosen2), path: chosen2 };
        }
        if (process.platform === "darwin") {
          const appleScript = 'POSIX path of (choose folder with prompt "Pilih Folder Unduhan DownNux")';
          const { stdout: stdout2 } = await execFileAsync4("osascript", ["-e", appleScript]);
          const chosen2 = stdout2.trim().replace(/\/$/, "");
          return { ok: Boolean(chosen2), path: chosen2 };
        }
        const { stdout } = await execFileAsync4("zenity", [
          "--file-selection",
          "--directory",
          "--title=Pilih Folder Unduhan DownNux"
        ], {
          env: {
            ...process.env,
            DISPLAY: process.env.DISPLAY || ":0",
            WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || "wayland-0"
          }
        });
        const chosen = stdout.trim();
        return { ok: Boolean(chosen), path: chosen };
      } catch (err) {
        log9.warn("Folder chooser canceled or error:", err);
        return { ok: false };
      }
    },
    "settings.get": () => settings.get(),
    "settings.update": (p) => {
      const next = settings.update(p);
      manager.onSettingsChanged();
      return next;
    },
    "scheduler.get": () => schedulerStore.get(),
    "scheduler.update": (p) => schedulerStore.update(p),
    "scheduler.runNow": () => schedulerEngine.runNow(),
    "daemon.shutdown": (p) => {
      setTimeout(() => void shutdown("diminta klien", p?.pauseAll ?? false), 50);
      return { ok: true };
    },
    "app.checkUpdate": async () => {
      const CURRENT_VERSION = VERSION || "0.0.8";
      try {
        const res = await fetch("https://api.github.com/repos/Nuril09/DownNux-Manager/releases/latest", {
          headers: { "User-Agent": "DownNux-Manager-Updater" }
        });
        const isDev = fs11.existsSync(path11.join(process.cwd(), "scripts/install-dev.sh"));
        if (!res.ok) {
          return {
            currentVersion: CURRENT_VERSION,
            latestVersion: CURRENT_VERSION,
            hasUpdate: false,
            releaseName: `DownNux Manager v${CURRENT_VERSION}`,
            releaseUrl: "https://github.com/Nuril09/DownNux-Manager/releases",
            releaseNotes: "Local build active. No remote releases returned.",
            publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
            isDev
          };
        }
        const data = await res.json();
        const tag = (data.tag_name || "").replace(/^v/, "");
        const hasUpdate = Boolean(tag && tag !== CURRENT_VERSION);
        return {
          currentVersion: CURRENT_VERSION,
          latestVersion: tag || CURRENT_VERSION,
          hasUpdate,
          releaseName: data.name || data.tag_name,
          releaseUrl: data.html_url,
          releaseNotes: data.body || "",
          publishedAt: data.published_at || (/* @__PURE__ */ new Date()).toISOString(),
          assets: (data.assets || []).map((a) => ({
            name: a.name,
            size: a.size,
            downloadUrl: a.browser_download_url
          })),
          isDev
        };
      } catch {
        return {
          currentVersion: CURRENT_VERSION,
          latestVersion: CURRENT_VERSION,
          hasUpdate: false,
          releaseName: `DownNux Manager v${CURRENT_VERSION}`,
          releaseUrl: "https://github.com/Nuril09/DownNux-Manager/releases",
          releaseNotes: "Unable to connect to GitHub releases.",
          publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
          isDev: fs11.existsSync(path11.join(process.cwd(), "scripts/install-dev.sh"))
        };
      }
    },
    "app.rebuildDev": async () => {
      const scriptPath = path11.join(process.cwd(), "scripts/install-dev.sh");
      if (!fs11.existsSync(scriptPath)) {
        return { ok: false, error: "Not in dev workspace" };
      }
      try {
        const child = spawn5("bash", [scriptPath], {
          cwd: process.cwd(),
          detached: true,
          stdio: "ignore"
        });
        child.unref();
        return { ok: true, message: "Rebuilding and refreshing in background..." };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
  };
  const engineState = {
    daemonReady: true,
    engineReady: false,
    engineError: null,
    version: VERSION
  };
  const server = new IpcServer(
    paths.socketPath,
    async (method, params) => {
      if ((method === "task.add" || method === "task.resume") && !engineState.engineReady) {
        throw new Error(engineState.engineError || "Download engine is not ready.");
      }
      const h = handlers[method];
      if (!h) throw new Error(`Method belum diimplementasikan: ${method}`);
      return h(params);
    },
    () => engineState
  );
  await assertSocketFree(paths.socketPath);
  manager.on("task", (t) => server.broadcast({ event: "task.updated", data: t }));
  manager.on("removed", (id) => server.broadcast({ event: "task.removed", data: { id } }));
  try {
    await engine.start();
    engineState.engineReady = true;
    engineState.engineError = null;
    await engine.setGlobalSpeedLimit(settings.get().globalSpeedLimit);
    manager.init();
  } catch (err) {
    engineState.engineError = err.message || String(err);
    log9.error("Engine gagal start (HTTP RPC tetap aktif untuk diagnostik):", err);
  }
  await server.listen();
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("uncaughtException", (err) => log9.error("uncaughtException", err));
  process.on("unhandledRejection", (err) => log9.error("unhandledRejection", err));
  log9.info(`Daemon ${VERSION} siap (pid ${process.pid}, engineReady=${engineState.engineReady})`);
}
main().catch((err) => {
  log9.error("Daemon gagal start", err);
  process.exit(1);
});
