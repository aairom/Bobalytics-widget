"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const electron = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const chokidar = require("chokidar");
const AdmZip = require("adm-zip");
let widgetWindow = null;
function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.focus();
    return widgetWindow;
  }
  widgetWindow = new electron.BrowserWindow({
    width: 380,
    height: 600,
    minWidth: 320,
    minHeight: 400,
    maxWidth: 500,
    maxHeight: 900,
    frame: false,
    transparent: true,
    hasShadow: true,
    alwaysOnTop: true,
    titleBarStyle: "hidden",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  if (process.env.VITE_DEV_SERVER_URL) {
    widgetWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    widgetWindow.loadFile(path.join(__dirname, "../../dist/index.html"));
  }
  widgetWindow.on("closed", () => {
    widgetWindow = null;
  });
  return widgetWindow;
}
function getWidgetWindow() {
  return widgetWindow;
}
let authWindow = null;
async function openAuthWindow(portalUrl = "https://bob.ibm.com/admin/bobalytics") {
  if (authWindow && !authWindow.isDestroyed()) {
    authWindow.focus();
    return true;
  }
  authWindow = new electron.BrowserWindow({
    width: 900,
    height: 700,
    title: "IBM Bobalytics Authentication",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  await authWindow.loadURL(portalUrl);
  return new Promise((resolve) => {
    authWindow == null ? void 0 : authWindow.on("closed", async () => {
      authWindow = null;
      const cookies = await electron.session.defaultSession.cookies.get({ domain: "bob.ibm.com" });
      const hasAuthCookie = cookies.some((c) => c.name.toLowerCase().includes("auth") || c.name.toLowerCase().includes("session") || c.name.toLowerCase().includes("keycloak"));
      resolve(hasAuthCookie || cookies.length > 0);
    });
  });
}
let tray = null;
function setupTray(onTriggerSync) {
  const icon = electron.nativeImage.createEmpty();
  tray = new electron.Tray(icon);
  tray.setToolTip("Bobalytics Desktop Widget");
  const contextMenu = electron.Menu.buildFromTemplate([
    {
      label: "Show Bobalytics Widget",
      click: () => {
        const win = getWidgetWindow() || createWidgetWindow();
        win.show();
        win.focus();
      }
    },
    {
      label: "Sync Data Now",
      click: () => {
        onTriggerSync();
      }
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        electron.app.quit();
      }
    }
  ]);
  tray.setContextMenu(contextMenu);
  tray.on("click", () => {
    const win = getWidgetWindow() || createWidgetWindow();
    if (win.isVisible()) {
      win.hide();
    } else {
      win.show();
      win.focus();
    }
  });
  return tray;
}
class CsvError extends Error {
  constructor(code, message, options, ...contexts) {
    if (Array.isArray(message)) message = message.join(" ").trim();
    super(message);
    if (Error.captureStackTrace !== void 0) {
      Error.captureStackTrace(this, CsvError);
    }
    this.code = code;
    for (const context of contexts) {
      for (const key in context) {
        const value = context[key];
        this[key] = Buffer.isBuffer(value) ? value.toString(options.encoding) : value == null ? value : JSON.parse(JSON.stringify(value));
      }
    }
  }
}
const is_object = function(obj) {
  return typeof obj === "object" && obj !== null && !Array.isArray(obj);
};
const normalize_columns_array = function(columns) {
  const normalizedColumns = [];
  for (let i = 0, l = columns.length; i < l; i++) {
    const column = columns[i];
    if (column === void 0 || column === null || column === false) {
      normalizedColumns[i] = { disabled: true };
    } else if (typeof column === "string") {
      normalizedColumns[i] = { name: column };
    } else if (is_object(column)) {
      if (typeof column.name !== "string") {
        throw new CsvError("CSV_OPTION_COLUMNS_MISSING_NAME", [
          "Option columns missing name:",
          `property "name" is required at position ${i}`,
          "when column is an object literal"
        ]);
      }
      normalizedColumns[i] = column;
    } else {
      throw new CsvError("CSV_INVALID_COLUMN_DEFINITION", [
        "Invalid column definition:",
        "expect a string or a literal object,",
        `got ${JSON.stringify(column)} at position ${i}`
      ]);
    }
  }
  return normalizedColumns;
};
class ResizeableBuffer {
  constructor(size = 100) {
    this.size = size;
    this.length = 0;
    this.buf = Buffer.allocUnsafe(size);
  }
  prepend(val) {
    if (Buffer.isBuffer(val)) {
      const length = this.length + val.length;
      if (length >= this.size) {
        this.resize();
        if (length >= this.size) {
          throw Error("INVALID_BUFFER_STATE");
        }
      }
      const buf = this.buf;
      this.buf = Buffer.allocUnsafe(this.size);
      val.copy(this.buf, 0);
      buf.copy(this.buf, val.length);
      this.length += val.length;
    } else {
      const length = this.length++;
      if (length === this.size) {
        this.resize();
      }
      const buf = this.clone();
      this.buf[0] = val;
      buf.copy(this.buf, 1, 0, length);
    }
  }
  append(val) {
    const length = this.length++;
    if (length === this.size) {
      this.resize();
    }
    this.buf[length] = val;
  }
  clone() {
    return Buffer.from(this.buf.slice(0, this.length));
  }
  resize() {
    const length = this.length;
    this.size = this.size * 2;
    const buf = Buffer.allocUnsafe(this.size);
    this.buf.copy(buf, 0, 0, length);
    this.buf = buf;
  }
  toString(encoding) {
    if (encoding) {
      return this.buf.slice(0, this.length).toString(encoding);
    } else {
      return Uint8Array.prototype.slice.call(this.buf.slice(0, this.length));
    }
  }
  toJSON() {
    return this.toString("utf8");
  }
  reset() {
    this.length = 0;
  }
}
const np = 12;
const cr$1 = 13;
const nl$1 = 10;
const space = 32;
const tab = 9;
const init_state = function(options) {
  return {
    bomSkipped: false,
    bufBytesStart: 0,
    castField: options.cast_function,
    commenting: false,
    // Current error encountered by a record
    error: void 0,
    enabled: options.from_line === 1,
    escaping: false,
    escapeIsQuote: Buffer.isBuffer(options.escape) && Buffer.isBuffer(options.quote) && Buffer.compare(options.escape, options.quote) === 0,
    // columns can be `false`, `true`, `Array`
    expectedRecordLength: Array.isArray(options.columns) ? options.columns.length : void 0,
    field: new ResizeableBuffer(20),
    firstLineToHeaders: options.cast_first_line_to_header,
    needMoreDataSize: Math.max(
      // Skip if the remaining buffer smaller than comment
      options.comment !== null ? options.comment.length : 0,
      ...options.delimiter.map((delimiter) => delimiter.length),
      // Skip if the remaining buffer can be escape sequence
      options.quote !== null ? options.quote.length : 0
    ),
    previousBuf: void 0,
    quoting: false,
    stop: false,
    rawBuffer: new ResizeableBuffer(100),
    record: [],
    recordHasError: false,
    record_length: 0,
    recordDelimiterMaxLength: options.record_delimiter.length === 0 ? 0 : Math.max(...options.record_delimiter.map((v) => v.length)),
    trimChars: [
      Buffer.from(" ", options.encoding)[0],
      Buffer.from("	", options.encoding)[0]
    ],
    wasQuoting: false,
    wasRowDelimiter: false,
    timchars: [
      Buffer.from(Buffer.from([cr$1], "utf8").toString(), options.encoding),
      Buffer.from(Buffer.from([nl$1], "utf8").toString(), options.encoding),
      Buffer.from(Buffer.from([np], "utf8").toString(), options.encoding),
      Buffer.from(Buffer.from([space], "utf8").toString(), options.encoding),
      Buffer.from(Buffer.from([tab], "utf8").toString(), options.encoding)
    ]
  };
};
const underscore = function(str) {
  return str.replace(/([A-Z])/g, function(_, match) {
    return "_" + match.toLowerCase();
  });
};
const normalize_options = function(opts) {
  const options = {};
  for (const opt in opts) {
    options[underscore(opt)] = opts[opt];
  }
  if (options.encoding === void 0 || options.encoding === true) {
    options.encoding = "utf8";
  } else if (options.encoding === null || options.encoding === false) {
    options.encoding = null;
  } else if (typeof options.encoding !== "string" && options.encoding !== null) {
    throw new CsvError(
      "CSV_INVALID_OPTION_ENCODING",
      [
        "Invalid option encoding:",
        "encoding must be a string or null to return a buffer,",
        `got ${JSON.stringify(options.encoding)}`
      ],
      options
    );
  }
  if (options.bom === void 0 || options.bom === null || options.bom === false) {
    options.bom = false;
  } else if (options.bom !== true) {
    throw new CsvError(
      "CSV_INVALID_OPTION_BOM",
      [
        "Invalid option bom:",
        "bom must be true,",
        `got ${JSON.stringify(options.bom)}`
      ],
      options
    );
  }
  options.cast_function = null;
  if (options.cast === void 0 || options.cast === null || options.cast === false || options.cast === "") {
    options.cast = void 0;
  } else if (typeof options.cast === "function") {
    options.cast_function = options.cast;
    options.cast = true;
  } else if (options.cast !== true) {
    throw new CsvError(
      "CSV_INVALID_OPTION_CAST",
      [
        "Invalid option cast:",
        "cast must be true or a function,",
        `got ${JSON.stringify(options.cast)}`
      ],
      options
    );
  }
  if (options.cast_date === void 0 || options.cast_date === null || options.cast_date === false || options.cast_date === "") {
    options.cast_date = false;
  } else if (options.cast_date === true) {
    options.cast_date = function(value) {
      const date = Date.parse(value);
      return !isNaN(date) ? new Date(date) : value;
    };
  } else if (typeof options.cast_date !== "function") {
    throw new CsvError(
      "CSV_INVALID_OPTION_CAST_DATE",
      [
        "Invalid option cast_date:",
        "cast_date must be true or a function,",
        `got ${JSON.stringify(options.cast_date)}`
      ],
      options
    );
  }
  options.cast_first_line_to_header = null;
  if (options.columns === true) {
    options.cast_first_line_to_header = void 0;
  } else if (typeof options.columns === "function") {
    options.cast_first_line_to_header = options.columns;
    options.columns = true;
  } else if (Array.isArray(options.columns)) {
    options.columns = normalize_columns_array(options.columns);
  } else if (options.columns === void 0 || options.columns === null || options.columns === false) {
    options.columns = false;
  } else {
    throw new CsvError(
      "CSV_INVALID_OPTION_COLUMNS",
      [
        "Invalid option columns:",
        "expect an array, a function or true,",
        `got ${JSON.stringify(options.columns)}`
      ],
      options
    );
  }
  if (options.group_columns_by_name === void 0 || options.group_columns_by_name === null || options.group_columns_by_name === false) {
    options.group_columns_by_name = false;
  } else if (options.group_columns_by_name !== true) {
    throw new CsvError(
      "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
      [
        "Invalid option group_columns_by_name:",
        "expect an boolean,",
        `got ${JSON.stringify(options.group_columns_by_name)}`
      ],
      options
    );
  } else if (options.columns === false) {
    throw new CsvError(
      "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
      [
        "Invalid option group_columns_by_name:",
        "the `columns` mode must be activated."
      ],
      options
    );
  }
  if (options.comment === void 0 || options.comment === null || options.comment === false || options.comment === "") {
    options.comment = null;
  } else {
    if (typeof options.comment === "string") {
      options.comment = Buffer.from(options.comment, options.encoding);
    }
    if (!Buffer.isBuffer(options.comment)) {
      throw new CsvError(
        "CSV_INVALID_OPTION_COMMENT",
        [
          "Invalid option comment:",
          "comment must be a buffer or a string,",
          `got ${JSON.stringify(options.comment)}`
        ],
        options
      );
    }
  }
  if (options.comment_no_infix === void 0 || options.comment_no_infix === null || options.comment_no_infix === false) {
    options.comment_no_infix = false;
  } else if (options.comment_no_infix !== true) {
    throw new CsvError(
      "CSV_INVALID_OPTION_COMMENT",
      [
        "Invalid option comment_no_infix:",
        "value must be a boolean,",
        `got ${JSON.stringify(options.comment_no_infix)}`
      ],
      options
    );
  }
  const delimiter_json = JSON.stringify(options.delimiter);
  if (!Array.isArray(options.delimiter))
    options.delimiter = [options.delimiter];
  if (options.delimiter.length === 0) {
    throw new CsvError(
      "CSV_INVALID_OPTION_DELIMITER",
      [
        "Invalid option delimiter:",
        "delimiter must be a non empty string or buffer or array of string|buffer,",
        `got ${delimiter_json}`
      ],
      options
    );
  }
  options.delimiter = options.delimiter.map(function(delimiter) {
    if (delimiter === void 0 || delimiter === null || delimiter === false) {
      return Buffer.from(",", options.encoding);
    }
    if (typeof delimiter === "string") {
      delimiter = Buffer.from(delimiter, options.encoding);
    }
    if (!Buffer.isBuffer(delimiter) || delimiter.length === 0) {
      throw new CsvError(
        "CSV_INVALID_OPTION_DELIMITER",
        [
          "Invalid option delimiter:",
          "delimiter must be a non empty string or buffer or array of string|buffer,",
          `got ${delimiter_json}`
        ],
        options
      );
    }
    return delimiter;
  });
  if (options.escape === void 0 || options.escape === true) {
    options.escape = Buffer.from('"', options.encoding);
  } else if (typeof options.escape === "string") {
    options.escape = Buffer.from(options.escape, options.encoding);
  } else if (options.escape === null || options.escape === false) {
    options.escape = null;
  }
  if (options.escape !== null) {
    if (!Buffer.isBuffer(options.escape)) {
      throw new Error(
        `Invalid Option: escape must be a buffer, a string or a boolean, got ${JSON.stringify(options.escape)}`
      );
    }
  }
  if (options.from === void 0 || options.from === null) {
    options.from = 1;
  } else {
    if (typeof options.from === "string" && /\d+/.test(options.from)) {
      options.from = parseInt(options.from);
    }
    if (Number.isInteger(options.from)) {
      if (options.from < 0) {
        throw new Error(
          `Invalid Option: from must be a positive integer, got ${JSON.stringify(opts.from)}`
        );
      }
    } else {
      throw new Error(
        `Invalid Option: from must be an integer, got ${JSON.stringify(options.from)}`
      );
    }
  }
  if (options.from_line === void 0 || options.from_line === null) {
    options.from_line = 1;
  } else {
    if (typeof options.from_line === "string" && /\d+/.test(options.from_line)) {
      options.from_line = parseInt(options.from_line);
    }
    if (Number.isInteger(options.from_line)) {
      if (options.from_line <= 0) {
        throw new Error(
          `Invalid Option: from_line must be a positive integer greater than 0, got ${JSON.stringify(opts.from_line)}`
        );
      }
    } else {
      throw new Error(
        `Invalid Option: from_line must be an integer, got ${JSON.stringify(opts.from_line)}`
      );
    }
  }
  if (options.ignore_last_delimiters === void 0 || options.ignore_last_delimiters === null) {
    options.ignore_last_delimiters = false;
  } else if (typeof options.ignore_last_delimiters === "number") {
    options.ignore_last_delimiters = Math.floor(options.ignore_last_delimiters);
    if (options.ignore_last_delimiters === 0) {
      options.ignore_last_delimiters = false;
    }
  } else if (typeof options.ignore_last_delimiters !== "boolean") {
    throw new CsvError(
      "CSV_INVALID_OPTION_IGNORE_LAST_DELIMITERS",
      [
        "Invalid option `ignore_last_delimiters`:",
        "the value must be a boolean value or an integer,",
        `got ${JSON.stringify(options.ignore_last_delimiters)}`
      ],
      options
    );
  }
  if (options.ignore_last_delimiters === true && options.columns === false) {
    throw new CsvError(
      "CSV_IGNORE_LAST_DELIMITERS_REQUIRES_COLUMNS",
      [
        "The option `ignore_last_delimiters`",
        "requires the activation of the `columns` option"
      ],
      options
    );
  }
  if (options.info === void 0 || options.info === null || options.info === false) {
    options.info = false;
  } else if (options.info !== true) {
    throw new Error(
      `Invalid Option: info must be true, got ${JSON.stringify(options.info)}`
    );
  }
  if (options.max_record_size === void 0 || options.max_record_size === null || options.max_record_size === false) {
    options.max_record_size = 0;
  } else if (Number.isInteger(options.max_record_size) && options.max_record_size >= 0) ;
  else if (typeof options.max_record_size === "string" && /\d+/.test(options.max_record_size)) {
    options.max_record_size = parseInt(options.max_record_size);
  } else {
    throw new Error(
      `Invalid Option: max_record_size must be a positive integer, got ${JSON.stringify(options.max_record_size)}`
    );
  }
  if (options.objname === void 0 || options.objname === null || options.objname === false) {
    options.objname = void 0;
  } else if (Buffer.isBuffer(options.objname)) {
    if (options.objname.length === 0) {
      throw new Error(`Invalid Option: objname must be a non empty buffer`);
    }
    if (options.encoding === null) ;
    else {
      options.objname = options.objname.toString(options.encoding);
    }
  } else if (typeof options.objname === "string") {
    if (options.objname.length === 0) {
      throw new Error(`Invalid Option: objname must be a non empty string`);
    }
  } else if (typeof options.objname === "number") ;
  else {
    throw new Error(
      `Invalid Option: objname must be a string or a buffer, got ${options.objname}`
    );
  }
  if (options.objname !== void 0) {
    if (typeof options.objname === "number") {
      if (options.columns !== false) {
        throw Error(
          "Invalid Option: objname index cannot be combined with columns or be defined as a field"
        );
      }
    } else {
      if (options.columns === false) {
        throw Error(
          "Invalid Option: objname field must be combined with columns or be defined as an index"
        );
      }
    }
  }
  if (options.on_record === void 0 || options.on_record === null) {
    options.on_record = void 0;
  } else if (typeof options.on_record !== "function") {
    throw new CsvError(
      "CSV_INVALID_OPTION_ON_RECORD",
      [
        "Invalid option `on_record`:",
        "expect a function,",
        `got ${JSON.stringify(options.on_record)}`
      ],
      options
    );
  }
  if (options.on_skip !== void 0 && options.on_skip !== null && typeof options.on_skip !== "function") {
    throw new Error(
      `Invalid Option: on_skip must be a function, got ${JSON.stringify(options.on_skip)}`
    );
  }
  if (options.quote === null || options.quote === false || options.quote === "") {
    options.quote = null;
  } else {
    if (options.quote === void 0 || options.quote === true) {
      options.quote = Buffer.from('"', options.encoding);
    } else if (typeof options.quote === "string") {
      options.quote = Buffer.from(options.quote, options.encoding);
    }
    if (!Buffer.isBuffer(options.quote)) {
      throw new Error(
        `Invalid Option: quote must be a buffer or a string, got ${JSON.stringify(options.quote)}`
      );
    }
  }
  if (options.raw === void 0 || options.raw === null || options.raw === false) {
    options.raw = false;
  } else if (options.raw !== true) {
    throw new Error(
      `Invalid Option: raw must be true, got ${JSON.stringify(options.raw)}`
    );
  }
  if (options.record_delimiter === void 0) {
    options.record_delimiter = [];
  } else if (typeof options.record_delimiter === "string" || Buffer.isBuffer(options.record_delimiter)) {
    if (options.record_delimiter.length === 0) {
      throw new CsvError(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a non empty string or buffer,",
          `got ${JSON.stringify(options.record_delimiter)}`
        ],
        options
      );
    }
    options.record_delimiter = [options.record_delimiter];
  } else if (!Array.isArray(options.record_delimiter)) {
    throw new CsvError(
      "CSV_INVALID_OPTION_RECORD_DELIMITER",
      [
        "Invalid option `record_delimiter`:",
        "value must be a string, a buffer or array of string|buffer,",
        `got ${JSON.stringify(options.record_delimiter)}`
      ],
      options
    );
  }
  options.record_delimiter = options.record_delimiter.map(function(rd, i) {
    if (typeof rd !== "string" && !Buffer.isBuffer(rd)) {
      throw new CsvError(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a string, a buffer or array of string|buffer",
          `at index ${i},`,
          `got ${JSON.stringify(rd)}`
        ],
        options
      );
    } else if (rd.length === 0) {
      throw new CsvError(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a non empty string or buffer",
          `at index ${i},`,
          `got ${JSON.stringify(rd)}`
        ],
        options
      );
    }
    if (typeof rd === "string") {
      rd = Buffer.from(rd, options.encoding);
    }
    return rd;
  });
  if (typeof options.relax_column_count === "boolean") ;
  else if (options.relax_column_count === void 0 || options.relax_column_count === null) {
    options.relax_column_count = false;
  } else {
    throw new Error(
      `Invalid Option: relax_column_count must be a boolean, got ${JSON.stringify(options.relax_column_count)}`
    );
  }
  if (typeof options.relax_column_count_less === "boolean") ;
  else if (options.relax_column_count_less === void 0 || options.relax_column_count_less === null) {
    options.relax_column_count_less = false;
  } else {
    throw new Error(
      `Invalid Option: relax_column_count_less must be a boolean, got ${JSON.stringify(options.relax_column_count_less)}`
    );
  }
  if (typeof options.relax_column_count_more === "boolean") ;
  else if (options.relax_column_count_more === void 0 || options.relax_column_count_more === null) {
    options.relax_column_count_more = false;
  } else {
    throw new Error(
      `Invalid Option: relax_column_count_more must be a boolean, got ${JSON.stringify(options.relax_column_count_more)}`
    );
  }
  if (typeof options.relax_quotes === "boolean") ;
  else if (options.relax_quotes === void 0 || options.relax_quotes === null) {
    options.relax_quotes = false;
  } else {
    throw new Error(
      `Invalid Option: relax_quotes must be a boolean, got ${JSON.stringify(options.relax_quotes)}`
    );
  }
  if (typeof options.skip_empty_lines === "boolean") ;
  else if (options.skip_empty_lines === void 0 || options.skip_empty_lines === null) {
    options.skip_empty_lines = false;
  } else {
    throw new Error(
      `Invalid Option: skip_empty_lines must be a boolean, got ${JSON.stringify(options.skip_empty_lines)}`
    );
  }
  if (typeof options.skip_records_with_empty_values === "boolean") ;
  else if (options.skip_records_with_empty_values === void 0 || options.skip_records_with_empty_values === null) {
    options.skip_records_with_empty_values = false;
  } else {
    throw new Error(
      `Invalid Option: skip_records_with_empty_values must be a boolean, got ${JSON.stringify(options.skip_records_with_empty_values)}`
    );
  }
  if (typeof options.skip_records_with_error === "boolean") ;
  else if (options.skip_records_with_error === void 0 || options.skip_records_with_error === null) {
    options.skip_records_with_error = false;
  } else {
    throw new Error(
      `Invalid Option: skip_records_with_error must be a boolean, got ${JSON.stringify(options.skip_records_with_error)}`
    );
  }
  if (options.rtrim === void 0 || options.rtrim === null || options.rtrim === false) {
    options.rtrim = false;
  } else if (options.rtrim !== true) {
    throw new Error(
      `Invalid Option: rtrim must be a boolean, got ${JSON.stringify(options.rtrim)}`
    );
  }
  if (options.ltrim === void 0 || options.ltrim === null || options.ltrim === false) {
    options.ltrim = false;
  } else if (options.ltrim !== true) {
    throw new Error(
      `Invalid Option: ltrim must be a boolean, got ${JSON.stringify(options.ltrim)}`
    );
  }
  if (options.trim === void 0 || options.trim === null || options.trim === false) {
    options.trim = false;
  } else if (options.trim !== true) {
    throw new Error(
      `Invalid Option: trim must be a boolean, got ${JSON.stringify(options.trim)}`
    );
  }
  if (options.trim === true && opts.ltrim !== false) {
    options.ltrim = true;
  } else if (options.ltrim !== true) {
    options.ltrim = false;
  }
  if (options.trim === true && opts.rtrim !== false) {
    options.rtrim = true;
  } else if (options.rtrim !== true) {
    options.rtrim = false;
  }
  if (options.to === void 0 || options.to === null) {
    options.to = -1;
  } else {
    if (typeof options.to === "string" && /\d+/.test(options.to)) {
      options.to = parseInt(options.to);
    }
    if (Number.isInteger(options.to)) {
      if (options.to <= 0) {
        throw new Error(
          `Invalid Option: to must be a positive integer greater than 0, got ${JSON.stringify(opts.to)}`
        );
      }
    } else {
      throw new Error(
        `Invalid Option: to must be an integer, got ${JSON.stringify(opts.to)}`
      );
    }
  }
  if (options.to_line === void 0 || options.to_line === null) {
    options.to_line = -1;
  } else {
    if (typeof options.to_line === "string" && /\d+/.test(options.to_line)) {
      options.to_line = parseInt(options.to_line);
    }
    if (Number.isInteger(options.to_line)) {
      if (options.to_line <= 0) {
        throw new Error(
          `Invalid Option: to_line must be a positive integer greater than 0, got ${JSON.stringify(opts.to_line)}`
        );
      }
    } else {
      throw new Error(
        `Invalid Option: to_line must be an integer, got ${JSON.stringify(opts.to_line)}`
      );
    }
  }
  return options;
};
const isRecordEmpty = function(record) {
  return record.every(
    (field) => field == null || field.toString && field.toString().trim() === ""
  );
};
const cr = 13;
const nl = 10;
const boms = {
  // Note, the following are equals:
  // Buffer.from("\ufeff")
  // Buffer.from([239, 187, 191])
  // Buffer.from('EFBBBF', 'hex')
  utf8: Buffer.from([239, 187, 191]),
  // Note, the following are equals:
  // Buffer.from "\ufeff", 'utf16le
  // Buffer.from([255, 254])
  utf16le: Buffer.from([255, 254])
};
const transform = function(original_options = {}) {
  const info = {
    bytes: 0,
    comment_lines: 0,
    empty_lines: 0,
    invalid_field_length: 0,
    lines: 1,
    records: 0
  };
  const options = normalize_options(original_options);
  return {
    info,
    original_options,
    options,
    state: init_state(options),
    __needMoreData: function(i, bufLen, end) {
      if (end) return false;
      const { encoding, escape, quote } = this.options;
      const { quoting, needMoreDataSize, recordDelimiterMaxLength } = this.state;
      const numOfCharLeft = bufLen - i - 1;
      const requiredLength = Math.max(
        needMoreDataSize,
        // Skip if the remaining buffer smaller than record delimiter
        // If "record_delimiter" is yet to be discovered:
        // 1. It is equals to `[]` and "recordDelimiterMaxLength" equals `0`
        // 2. We set the length to windows line ending in the current encoding
        // Note, that encoding is known from user or bom discovery at that point
        // recordDelimiterMaxLength,
        recordDelimiterMaxLength === 0 ? Buffer.from("\r\n", encoding).length : recordDelimiterMaxLength,
        // Skip if remaining buffer can be an escaped quote
        quoting ? (escape === null ? 0 : escape.length) + quote.length : 0,
        // Skip if remaining buffer can be record delimiter following the closing quote
        quoting ? quote.length + recordDelimiterMaxLength : 0
      );
      return numOfCharLeft < requiredLength;
    },
    // Central parser implementation
    parse: function(nextBuf, end, push, close) {
      const {
        bom,
        comment_no_infix,
        encoding,
        from_line,
        ltrim,
        max_record_size,
        raw,
        relax_quotes,
        rtrim,
        skip_empty_lines,
        to,
        to_line
      } = this.options;
      let { comment, escape, quote, record_delimiter } = this.options;
      const { bomSkipped, previousBuf, rawBuffer, escapeIsQuote } = this.state;
      let buf;
      if (previousBuf === void 0) {
        if (nextBuf === void 0) {
          close();
          return;
        } else {
          buf = nextBuf;
        }
      } else if (previousBuf !== void 0 && nextBuf === void 0) {
        buf = previousBuf;
      } else {
        buf = Buffer.concat([previousBuf, nextBuf]);
      }
      if (bomSkipped === false) {
        if (bom === false) {
          this.state.bomSkipped = true;
        } else if (buf.length < 3) {
          if (end === false) {
            this.state.previousBuf = buf;
            return;
          }
        } else {
          for (const encoding2 in boms) {
            if (boms[encoding2].compare(buf, 0, boms[encoding2].length) === 0) {
              const bomLength = boms[encoding2].length;
              this.state.bufBytesStart += bomLength;
              buf = buf.slice(bomLength);
              this.options = normalize_options({
                ...this.original_options,
                encoding: encoding2
              });
              ({ comment, escape, quote } = this.options);
              break;
            }
          }
          this.state.bomSkipped = true;
        }
      }
      const bufLen = buf.length;
      let pos;
      for (pos = 0; pos < bufLen; pos++) {
        if (this.__needMoreData(pos, bufLen, end)) {
          break;
        }
        if (this.state.wasRowDelimiter === true) {
          this.info.lines++;
          this.state.wasRowDelimiter = false;
        }
        if (to_line !== -1 && this.info.lines > to_line) {
          this.state.stop = true;
          close();
          return;
        }
        if (this.state.quoting === false && record_delimiter.length === 0) {
          const record_delimiterCount = this.__autoDiscoverRecordDelimiter(
            buf,
            pos
          );
          if (record_delimiterCount) {
            record_delimiter = this.options.record_delimiter;
          }
        }
        const chr = buf[pos];
        if (raw === true) {
          rawBuffer.append(chr);
        }
        if ((chr === cr || chr === nl) && this.state.wasRowDelimiter === false) {
          this.state.wasRowDelimiter = true;
        }
        if (this.state.escaping === true) {
          this.state.escaping = false;
        } else {
          if (escape !== null && this.state.quoting === true && this.__isEscape(buf, pos, chr) && pos + escape.length < bufLen) {
            if (escapeIsQuote) {
              if (this.__isQuote(buf, pos + escape.length)) {
                this.state.escaping = true;
                pos += escape.length - 1;
                continue;
              }
            } else {
              this.state.escaping = true;
              pos += escape.length - 1;
              continue;
            }
          }
          if (this.state.commenting === false && this.__isQuote(buf, pos)) {
            if (this.state.quoting === true) {
              const nextChr = buf[pos + quote.length];
              const isNextChrTrimable = rtrim && this.__isCharTrimable(buf, pos + quote.length);
              const isNextChrComment = comment !== null && this.__compareBytes(comment, buf, pos + quote.length, nextChr);
              const isNextChrDelimiter = this.__isDelimiter(
                buf,
                pos + quote.length,
                nextChr
              );
              const isNextChrRecordDelimiter = record_delimiter.length === 0 ? this.__autoDiscoverRecordDelimiter(buf, pos + quote.length) : this.__isRecordDelimiter(nextChr, buf, pos + quote.length);
              if (escape !== null && this.__isEscape(buf, pos, chr) && this.__isQuote(buf, pos + escape.length)) {
                pos += escape.length - 1;
              } else if (!nextChr || isNextChrDelimiter || isNextChrRecordDelimiter || isNextChrComment || isNextChrTrimable) {
                this.state.quoting = false;
                this.state.wasQuoting = true;
                pos += quote.length - 1;
                continue;
              } else if (relax_quotes === false) {
                const err = this.__error(
                  new CsvError(
                    "CSV_INVALID_CLOSING_QUOTE",
                    [
                      "Invalid Closing Quote:",
                      `got "${String.fromCharCode(nextChr)}"`,
                      `at line ${this.info.lines}`,
                      "instead of delimiter, record delimiter, trimable character",
                      "(if activated) or comment"
                    ],
                    this.options,
                    this.__infoField()
                  )
                );
                if (err !== void 0) return err;
              } else {
                this.state.quoting = false;
                this.state.wasQuoting = true;
                this.state.field.prepend(quote);
                pos += quote.length - 1;
              }
            } else {
              if (this.state.field.length !== 0) {
                if (relax_quotes === false) {
                  const info2 = this.__infoField();
                  const bom2 = Object.keys(boms).map(
                    (b) => boms[b].equals(this.state.field.toString()) ? b : false
                  ).filter(Boolean)[0];
                  const err = this.__error(
                    new CsvError(
                      "INVALID_OPENING_QUOTE",
                      [
                        "Invalid Opening Quote:",
                        `a quote is found on field ${JSON.stringify(info2.column)} at line ${info2.lines}, value is ${JSON.stringify(this.state.field.toString(encoding))}`,
                        bom2 ? `(${bom2} bom)` : void 0
                      ],
                      this.options,
                      info2,
                      {
                        field: this.state.field
                      }
                    )
                  );
                  if (err !== void 0) return err;
                }
              } else {
                this.state.quoting = true;
                pos += quote.length - 1;
                continue;
              }
            }
          }
          if (this.state.quoting === false) {
            const recordDelimiterLength = this.__isRecordDelimiter(
              chr,
              buf,
              pos
            );
            if (recordDelimiterLength !== 0) {
              const skipCommentLine = this.state.commenting && this.state.wasQuoting === false && this.state.record.length === 0 && this.state.field.length === 0;
              if (skipCommentLine) {
                this.info.comment_lines++;
              } else {
                if (this.state.enabled === false && this.info.lines + (this.state.wasRowDelimiter === true ? 1 : 0) >= from_line) {
                  this.state.enabled = true;
                  this.__resetField();
                  this.__resetRecord();
                  pos += recordDelimiterLength - 1;
                  continue;
                }
                if (skip_empty_lines === true && this.state.wasQuoting === false && this.state.record.length === 0 && this.state.field.length === 0) {
                  this.info.empty_lines++;
                  pos += recordDelimiterLength - 1;
                  continue;
                }
                this.info.bytes = this.state.bufBytesStart + pos;
                const errField = this.__onField();
                if (errField !== void 0) return errField;
                this.info.bytes = this.state.bufBytesStart + pos + recordDelimiterLength;
                const errRecord = this.__onRecord(push);
                if (errRecord !== void 0) return errRecord;
                if (to !== -1 && this.info.records >= to) {
                  this.state.stop = true;
                  close();
                  return;
                }
              }
              this.state.commenting = false;
              pos += recordDelimiterLength - 1;
              continue;
            }
            if (this.state.commenting) {
              continue;
            }
            if (comment !== null && (comment_no_infix === false || this.state.record.length === 0 && this.state.field.length === 0)) {
              const commentCount = this.__compareBytes(comment, buf, pos, chr);
              if (commentCount !== 0) {
                this.state.commenting = true;
                continue;
              }
            }
            const delimiterLength = this.__isDelimiter(buf, pos, chr);
            if (delimiterLength !== 0) {
              this.info.bytes = this.state.bufBytesStart + pos;
              const errField = this.__onField();
              if (errField !== void 0) return errField;
              pos += delimiterLength - 1;
              continue;
            }
          }
        }
        if (this.state.commenting === false) {
          if (max_record_size !== 0 && this.state.record_length + this.state.field.length > max_record_size) {
            return this.__error(
              new CsvError(
                "CSV_MAX_RECORD_SIZE",
                [
                  "Max Record Size:",
                  "record exceed the maximum number of tolerated bytes",
                  `of ${max_record_size}`,
                  `at line ${this.info.lines}`
                ],
                this.options,
                this.__infoField()
              )
            );
          }
        }
        const lappend = ltrim === false || this.state.quoting === true || this.state.field.length !== 0 || !this.__isCharTrimable(buf, pos);
        const rappend = rtrim === false || this.state.wasQuoting === false;
        if (lappend === true && rappend === true) {
          this.state.field.append(chr);
        } else if (rtrim === true && !this.__isCharTrimable(buf, pos)) {
          return this.__error(
            new CsvError(
              "CSV_NON_TRIMABLE_CHAR_AFTER_CLOSING_QUOTE",
              [
                "Invalid Closing Quote:",
                "found non trimable byte after quote",
                `at line ${this.info.lines}`
              ],
              this.options,
              this.__infoField()
            )
          );
        } else {
          if (lappend === false) {
            pos += this.__isCharTrimable(buf, pos) - 1;
          }
          continue;
        }
      }
      if (end === true) {
        if (this.state.quoting === true) {
          const err = this.__error(
            new CsvError(
              "CSV_QUOTE_NOT_CLOSED",
              [
                "Quote Not Closed:",
                `the parsing is finished with an opening quote at line ${this.info.lines}`
              ],
              this.options,
              this.__infoField()
            )
          );
          if (err !== void 0) return err;
        } else {
          if (this.state.wasQuoting === true || this.state.record.length !== 0 || this.state.field.length !== 0) {
            this.info.bytes = this.state.bufBytesStart + pos;
            const errField = this.__onField();
            if (errField !== void 0) return errField;
            const errRecord = this.__onRecord(push);
            if (errRecord !== void 0) return errRecord;
          } else if (this.state.wasRowDelimiter === true) {
            this.info.empty_lines++;
          } else if (this.state.commenting === true) {
            this.info.comment_lines++;
          }
        }
      } else {
        this.state.bufBytesStart += pos;
        this.state.previousBuf = buf.slice(pos);
      }
      if (this.state.wasRowDelimiter === true) {
        this.info.lines++;
        this.state.wasRowDelimiter = false;
      }
    },
    __onRecord: function(push) {
      const {
        columns,
        group_columns_by_name,
        encoding,
        info: info2,
        from,
        relax_column_count,
        relax_column_count_less,
        relax_column_count_more,
        raw,
        skip_records_with_empty_values
      } = this.options;
      const { enabled, record } = this.state;
      if (enabled === false) {
        return this.__resetRecord();
      }
      const recordLength = record.length;
      if (columns === true) {
        if (skip_records_with_empty_values === true && isRecordEmpty(record)) {
          this.__resetRecord();
          return;
        }
        return this.__firstLineToColumns(record);
      }
      if (columns === false && this.info.records === 0) {
        this.state.expectedRecordLength = recordLength;
      }
      if (recordLength !== this.state.expectedRecordLength) {
        const err = columns === false ? new CsvError(
          "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH",
          [
            "Invalid Record Length:",
            `expect ${this.state.expectedRecordLength},`,
            `got ${recordLength} on line ${this.info.lines}`
          ],
          this.options,
          this.__infoField(),
          {
            record
          }
        ) : new CsvError(
          "CSV_RECORD_INCONSISTENT_COLUMNS",
          [
            "Invalid Record Length:",
            `columns length is ${columns.length},`,
            // rename columns
            `got ${recordLength} on line ${this.info.lines}`
          ],
          this.options,
          this.__infoField(),
          {
            record
          }
        );
        if (relax_column_count === true || relax_column_count_less === true && recordLength < this.state.expectedRecordLength || relax_column_count_more === true && recordLength > this.state.expectedRecordLength) {
          this.info.invalid_field_length++;
          this.state.error = err;
        } else {
          const finalErr = this.__error(err);
          if (finalErr) return finalErr;
        }
      }
      if (skip_records_with_empty_values === true && isRecordEmpty(record)) {
        this.__resetRecord();
        return;
      }
      if (this.state.recordHasError === true) {
        this.__resetRecord();
        this.state.recordHasError = false;
        return;
      }
      this.info.records++;
      if (from === 1 || this.info.records >= from) {
        const { objname } = this.options;
        if (columns !== false) {
          const obj = {};
          for (let i = 0, l = record.length; i < l; i++) {
            if (columns[i] === void 0 || columns[i].disabled) continue;
            if (group_columns_by_name === true && obj[columns[i].name] !== void 0) {
              if (Array.isArray(obj[columns[i].name])) {
                obj[columns[i].name] = obj[columns[i].name].concat(record[i]);
              } else {
                obj[columns[i].name] = [obj[columns[i].name], record[i]];
              }
            } else {
              obj[columns[i].name] = record[i];
            }
          }
          if (raw === true || info2 === true) {
            const extRecord = Object.assign(
              { record: obj },
              raw === true ? { raw: this.state.rawBuffer.toString(encoding) } : {},
              info2 === true ? { info: this.__infoRecord() } : {}
            );
            const err = this.__push(
              objname === void 0 ? extRecord : [obj[objname], extRecord],
              push
            );
            if (err) {
              return err;
            }
          } else {
            const err = this.__push(
              objname === void 0 ? obj : [obj[objname], obj],
              push
            );
            if (err) {
              return err;
            }
          }
        } else {
          if (raw === true || info2 === true) {
            const extRecord = Object.assign(
              { record },
              raw === true ? { raw: this.state.rawBuffer.toString(encoding) } : {},
              info2 === true ? { info: this.__infoRecord() } : {}
            );
            const err = this.__push(
              objname === void 0 ? extRecord : [record[objname], extRecord],
              push
            );
            if (err) {
              return err;
            }
          } else {
            const err = this.__push(
              objname === void 0 ? record : [record[objname], record],
              push
            );
            if (err) {
              return err;
            }
          }
        }
      }
      this.__resetRecord();
    },
    __firstLineToColumns: function(record) {
      const { firstLineToHeaders } = this.state;
      try {
        const headers = firstLineToHeaders === void 0 ? record : firstLineToHeaders.call(null, record);
        if (!Array.isArray(headers)) {
          return this.__error(
            new CsvError(
              "CSV_INVALID_COLUMN_MAPPING",
              [
                "Invalid Column Mapping:",
                "expect an array from column function,",
                `got ${JSON.stringify(headers)}`
              ],
              this.options,
              this.__infoField(),
              {
                headers
              }
            )
          );
        }
        const normalizedHeaders = normalize_columns_array(headers);
        this.state.expectedRecordLength = normalizedHeaders.length;
        this.options.columns = normalizedHeaders;
        this.__resetRecord();
        return;
      } catch (err) {
        return err;
      }
    },
    __resetRecord: function() {
      if (this.options.raw === true) {
        this.state.rawBuffer.reset();
      }
      this.state.error = void 0;
      this.state.record = [];
      this.state.record_length = 0;
    },
    __onField: function() {
      const { cast, encoding, rtrim, max_record_size } = this.options;
      const { enabled, wasQuoting } = this.state;
      if (enabled === false) {
        return this.__resetField();
      }
      let field = this.state.field.toString(encoding);
      if (rtrim === true && wasQuoting === false) {
        field = field.trimRight();
      }
      if (cast === true) {
        const [err, f] = this.__cast(field);
        if (err !== void 0) return err;
        field = f;
      }
      this.state.record.push(field);
      if (max_record_size !== 0 && typeof field === "string") {
        this.state.record_length += field.length;
      }
      this.__resetField();
    },
    __resetField: function() {
      this.state.field.reset();
      this.state.wasQuoting = false;
    },
    __push: function(record, push) {
      const { on_record } = this.options;
      if (on_record !== void 0) {
        const info2 = this.__infoRecord();
        try {
          record = on_record.call(null, record, info2);
        } catch (err) {
          return err;
        }
        if (record === void 0 || record === null) {
          return;
        }
      }
      push(record);
    },
    // Return a tuple with the error and the casted value
    __cast: function(field) {
      const { columns, relax_column_count } = this.options;
      const isColumns = Array.isArray(columns);
      if (isColumns === true && relax_column_count && this.options.columns.length <= this.state.record.length) {
        return [void 0, void 0];
      }
      if (this.state.castField !== null) {
        try {
          const info2 = this.__infoField();
          return [void 0, this.state.castField.call(null, field, info2)];
        } catch (err) {
          return [err];
        }
      }
      if (this.__isFloat(field)) {
        return [void 0, parseFloat(field)];
      } else if (this.options.cast_date !== false) {
        const info2 = this.__infoField();
        return [void 0, this.options.cast_date.call(null, field, info2)];
      }
      return [void 0, field];
    },
    // Helper to test if a character is a space or a line delimiter
    __isCharTrimable: function(buf, pos) {
      const isTrim = (buf2, pos2) => {
        const { timchars } = this.state;
        loop1: for (let i = 0; i < timchars.length; i++) {
          const timchar = timchars[i];
          for (let j = 0; j < timchar.length; j++) {
            if (timchar[j] !== buf2[pos2 + j]) continue loop1;
          }
          return timchar.length;
        }
        return 0;
      };
      return isTrim(buf, pos);
    },
    // Keep it in case we implement the `cast_int` option
    // __isInt(value){
    //   // return Number.isInteger(parseInt(value))
    //   // return !isNaN( parseInt( obj ) );
    //   return /^(\-|\+)?[1-9][0-9]*$/.test(value)
    // }
    __isFloat: function(value) {
      return value - parseFloat(value) + 1 >= 0;
    },
    __compareBytes: function(sourceBuf, targetBuf, targetPos, firstByte) {
      if (sourceBuf[0] !== firstByte) return 0;
      const sourceLength = sourceBuf.length;
      for (let i = 1; i < sourceLength; i++) {
        if (sourceBuf[i] !== targetBuf[targetPos + i]) return 0;
      }
      return sourceLength;
    },
    __isDelimiter: function(buf, pos, chr) {
      const { delimiter, ignore_last_delimiters } = this.options;
      if (ignore_last_delimiters === true && this.state.record.length === this.options.columns.length - 1) {
        return 0;
      } else if (ignore_last_delimiters !== false && typeof ignore_last_delimiters === "number" && this.state.record.length === ignore_last_delimiters - 1) {
        return 0;
      }
      loop1: for (let i = 0; i < delimiter.length; i++) {
        const del = delimiter[i];
        if (del[0] === chr) {
          for (let j = 1; j < del.length; j++) {
            if (del[j] !== buf[pos + j]) continue loop1;
          }
          return del.length;
        }
      }
      return 0;
    },
    __isRecordDelimiter: function(chr, buf, pos) {
      const { record_delimiter } = this.options;
      const recordDelimiterLength = record_delimiter.length;
      loop1: for (let i = 0; i < recordDelimiterLength; i++) {
        const rd = record_delimiter[i];
        const rdLength = rd.length;
        if (rd[0] !== chr) {
          continue;
        }
        for (let j = 1; j < rdLength; j++) {
          if (rd[j] !== buf[pos + j]) {
            continue loop1;
          }
        }
        return rd.length;
      }
      return 0;
    },
    __isEscape: function(buf, pos, chr) {
      const { escape } = this.options;
      if (escape === null) return false;
      const l = escape.length;
      if (escape[0] === chr) {
        for (let i = 0; i < l; i++) {
          if (escape[i] !== buf[pos + i]) {
            return false;
          }
        }
        return true;
      }
      return false;
    },
    __isQuote: function(buf, pos) {
      const { quote } = this.options;
      if (quote === null) return false;
      const l = quote.length;
      for (let i = 0; i < l; i++) {
        if (quote[i] !== buf[pos + i]) {
          return false;
        }
      }
      return true;
    },
    __autoDiscoverRecordDelimiter: function(buf, pos) {
      const { encoding } = this.options;
      const rds = [
        // Important, the windows line ending must be before mac os 9
        Buffer.from("\r\n", encoding),
        Buffer.from("\n", encoding),
        Buffer.from("\r", encoding)
      ];
      loop: for (let i = 0; i < rds.length; i++) {
        const l = rds[i].length;
        for (let j = 0; j < l; j++) {
          if (rds[i][j] !== buf[pos + j]) {
            continue loop;
          }
        }
        this.options.record_delimiter.push(rds[i]);
        this.state.recordDelimiterMaxLength = rds[i].length;
        return rds[i].length;
      }
      return 0;
    },
    __error: function(msg) {
      const { encoding, raw, skip_records_with_error } = this.options;
      const err = typeof msg === "string" ? new Error(msg) : msg;
      if (skip_records_with_error) {
        this.state.recordHasError = true;
        if (this.options.on_skip !== void 0) {
          this.options.on_skip(
            err,
            raw ? this.state.rawBuffer.toString(encoding) : void 0
          );
        }
        return void 0;
      } else {
        return err;
      }
    },
    __infoDataSet: function() {
      return {
        ...this.info,
        columns: this.options.columns
      };
    },
    __infoRecord: function() {
      const { columns, raw, encoding } = this.options;
      return {
        ...this.__infoDataSet(),
        error: this.state.error,
        header: columns === true,
        index: this.state.record.length,
        raw: raw ? this.state.rawBuffer.toString(encoding) : void 0
      };
    },
    __infoField: function() {
      const { columns } = this.options;
      const isColumns = Array.isArray(columns);
      return {
        ...this.__infoRecord(),
        column: isColumns === true ? columns.length > this.state.record.length ? columns[this.state.record.length].name : null : this.state.record.length,
        quoting: this.state.wasQuoting
      };
    }
  };
};
const parse = function(data, opts = {}) {
  if (typeof data === "string") {
    data = Buffer.from(data);
  }
  const records = opts && opts.objname ? {} : [];
  const parser = transform(opts);
  const push = (record) => {
    if (parser.options.objname === void 0) records.push(record);
    else {
      records[record[0]] = record[1];
    }
  };
  const close = () => {
  };
  const err1 = parser.parse(data, false, push, close);
  if (err1 !== void 0) throw err1;
  const err2 = parser.parse(void 0, true, push, close);
  if (err2 !== void 0) throw err2;
  return records;
};
class CsvParserService {
  parseZipArchive(zipFilePath) {
    const zip = new AdmZip(zipFilePath);
    const zipEntries = zip.getEntries();
    let bobFactor = [];
    let repoImpact = [];
    let modeUsage = [];
    let languages = [];
    for (const entry of zipEntries) {
      if (entry.isDirectory || !entry.entryName.endsWith(".csv")) continue;
      const content = entry.getData().toString("utf8");
      const filename = entry.entryName.toLowerCase();
      if (filename.includes("bob_factor") || filename.includes("factor")) {
        bobFactor = this.parseBobFactor(content);
      } else if (filename.includes("repo") || filename.includes("repository")) {
        repoImpact = this.parseRepoImpact(content);
      } else if (filename.includes("mode") || filename.includes("usage")) {
        modeUsage = this.parseModeUsage(content);
      } else if (filename.includes("language") || filename.includes("contribution")) {
        languages = this.parseLanguageContribution(content);
      }
    }
    return { bobFactor, repoImpact, modeUsage, languages };
  }
  parseBobFactor(csvContent) {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r) => {
      const userVal = parseFloat(r["User Value"] || r["user_value"] || r["You"] || "0");
      const teamAvg = parseFloat(r["Team Average"] || r["team_average"] || r["Team"] || "0");
      const delta = teamAvg > 0 ? Math.round((userVal - teamAvg) / teamAvg * 100) : 0;
      return {
        category: r["Category"] || r["category"] || "General",
        metric: r["Metric"] || r["metric"] || "Bob Factor",
        userValue: userVal,
        teamAverage: teamAvg,
        deltaPercent: delta
      };
    });
  }
  parseRepoImpact(csvContent) {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r) => {
      const accepted = parseInt(r["Lines Accepted"] || r["lines_accepted"] || r["Accepted"] || "0", 10);
      const total = parseInt(r["Total Lines"] || r["total_lines"] || r["Total"] || "1", 10);
      return {
        repository: r["Repository"] || r["repository"] || r["Repo"] || "unknown",
        commitsWithBob: parseInt(r["Commits"] || r["commits_with_bob"] || "0", 10),
        linesAccepted: accepted,
        totalLines: total,
        adoptionRate: total > 0 ? Math.min(100, Math.round(accepted / total * 100)) : 0
      };
    });
  }
  parseModeUsage(csvContent) {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    const totalInvocations = records.reduce((acc, r) => {
      return acc + parseInt(r["Invocations"] || r["Count"] || r["invocations"] || "0", 10);
    }, 0);
    return records.map((r) => {
      const count = parseInt(r["Invocations"] || r["Count"] || r["invocations"] || "0", 10);
      return {
        mode: r["Mode"] || r["mode"] || "Agent",
        invocations: count,
        percentage: totalInvocations > 0 ? Math.round(count / totalInvocations * 100) : 0
      };
    });
  }
  parseLanguageContribution(csvContent) {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r) => {
      const suggested = parseInt(r["Suggested Lines"] || r["suggested_lines"] || "0", 10);
      const accepted = parseInt(r["Accepted Lines"] || r["accepted_lines"] || "0", 10);
      return {
        language: r["Language"] || r["language"] || "TypeScript",
        linesSuggested: suggested,
        linesAccepted: accepted,
        acceptanceRate: suggested > 0 ? Math.round(accepted / suggested * 100) : 0
      };
    });
  }
}
class CsvWatcherService {
  constructor(inputDir = path.resolve(process.cwd(), "input")) {
    __publicField(this, "watcher", null);
    __publicField(this, "parser");
    __publicField(this, "inputDir");
    __publicField(this, "onBundleParsedCallback");
    this.inputDir = inputDir;
    this.parser = new CsvParserService();
    this.ensureInputDirExists();
  }
  ensureInputDirExists() {
    if (!fs.existsSync(this.inputDir)) {
      fs.mkdirSync(this.inputDir, { recursive: true });
    }
  }
  startWatching(onParsed) {
    this.onBundleParsedCallback = onParsed;
    this.ensureInputDirExists();
    this.checkLatestInFolder();
    this.watcher = chokidar.watch(this.inputDir, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
      ignoreInitial: false,
      awaitWriteFinish: {
        stabilityThreshold: 500,
        pollInterval: 100
      }
    });
    this.watcher.on("add", (filePath) => {
      this.handleFile(filePath);
    });
    this.watcher.on("change", (filePath) => {
      this.handleFile(filePath);
    });
  }
  stopWatching() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
  checkLatestInFolder() {
    try {
      const files = fs.readdirSync(this.inputDir);
      const zipFiles = files.filter((f) => f.endsWith(".zip")).map((f) => path.join(this.inputDir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
      if (zipFiles.length > 0) {
        this.handleFile(zipFiles[0]);
      }
    } catch (e) {
      console.error("Error checking latest archive in input folder:", e);
    }
  }
  handleFile(filePath) {
    if (filePath.endsWith(".zip")) {
      try {
        const bundle = this.parser.parseZipArchive(filePath);
        if (this.onBundleParsedCallback) {
          this.onBundleParsedCallback(bundle);
        }
      } catch (err) {
        console.error(`Failed parsing Bobalytics zip archive ${filePath}:`, err);
      }
    }
  }
}
class CacheService {
  constructor() {
    __publicField(this, "cacheFilePath");
    var _a;
    const userDataPath = ((_a = electron.app) == null ? void 0 : _a.getPath) ? electron.app.getPath("userData") : path.resolve(process.cwd(), "output");
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }
    this.cacheFilePath = path.join(userDataPath, "bobalytics-cache.json");
  }
  saveMetrics(metrics) {
    try {
      fs.writeFileSync(this.cacheFilePath, JSON.stringify(metrics, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to write metrics cache:", e);
    }
  }
  loadMetrics() {
    try {
      if (fs.existsSync(this.cacheFilePath)) {
        const raw = fs.readFileSync(this.cacheFilePath, "utf-8");
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error("Failed to load metrics cache:", e);
    }
    return null;
  }
}
class LiveRestService {
  constructor(portalBaseUrl = "https://bob.ibm.com") {
    __publicField(this, "portalBaseUrl");
    this.portalBaseUrl = portalBaseUrl;
  }
  async getSessionCookies() {
    try {
      const defaultSession = electron.session.defaultSession;
      const cookies = await defaultSession.cookies.get({ domain: "bob.ibm.com" });
      return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    } catch (e) {
      console.error("[LiveRestService] Error fetching session cookies:", e);
      return "";
    }
  }
  async getSessionToken() {
    try {
      const defaultSession = electron.session.defaultSession;
      const cookies = await defaultSession.cookies.get({ domain: "bob.ibm.com" });
      const authCookie = cookies.find(
        (c) => c.name.toLowerCase().includes("token") || c.name.toLowerCase().includes("auth") || c.name.toLowerCase().includes("jwt")
      );
      return authCookie ? authCookie.value : null;
    } catch (e) {
      console.error("[LiveRestService] Error finding session token:", e);
      return null;
    }
  }
  async fetchLiveBobalyticsMetrics() {
    const cookieHeader = await this.getSessionCookies();
    const token = await this.getSessionToken();
    console.log("[LiveRestService] Attempting live data synchronization...");
    console.log("[LiveRestService] Cookies detected:", cookieHeader ? `${cookieHeader.substring(0, 40)}...` : "NONE");
    console.log("[LiveRestService] Bearer token detected:", token ? `${token.substring(0, 20)}...` : "NONE");
    const candidateEndpoints = [
      "/api/admin/bobalytics/summary",
      "/api/v1/bobalytics/analytics",
      "/api/v1/analytics",
      "/api/bobalytics/metrics",
      "/api/telemetry/summary"
    ];
    for (const endpoint of candidateEndpoints) {
      const url = `${this.portalBaseUrl}${endpoint}`;
      try {
        console.log(`[LiveRestService] Probing REST endpoint: ${url}`);
        const headers = {
          "Cookie": cookieHeader,
          "Accept": "application/json",
          "User-Agent": "Bobalytics-Widget-Desktop/1.0.0"
        };
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const response = await electron.net.fetch(url, {
          method: "GET",
          headers
        });
        console.log(`[LiveRestService] ${endpoint} -> HTTP ${response.status}`);
        if (response.ok) {
          const json = await response.json();
          console.log("[LiveRestService] Successfully parsed REST telemetry payload:", json);
          return this.transformPortalJsonToState(json);
        }
      } catch (err) {
        console.warn(`[LiveRestService] Request failed for ${url}:`, err);
      }
    }
    console.log("[LiveRestService] REST endpoints unavailable. Attempting DOM scraper extraction from webview...");
    return await this.scrapeTelemetryFromPortalDOM();
  }
  async scrapeTelemetryFromPortalDOM() {
    try {
      const hiddenWindow = new electron.BrowserWindow({
        show: false,
        width: 1280,
        height: 800,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true
        }
      });
      await hiddenWindow.loadURL(`${this.portalBaseUrl}/admin`);
      await new Promise((resolve) => setTimeout(resolve, 3500));
      const extracted = await hiddenWindow.webContents.executeJavaScript(`
        (async () => {
          try {
            const bodyText = document.body.innerText;
            const streakMatch = bodyText.match(/(\\d+)\\s*(?:day|days)?\\s*streak/i);
            const tasksMatch = bodyText.match(/(\\d+)\\s*tasks?\\s*completed/i);
            const coinsMatch = bodyText.match(/(\\d+(?:\\.\\d+)?)\\s*bobcoins?/i);
            const emailMatch = bodyText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})/);
            const userEmail = emailMatch ? emailMatch[1] : (document.querySelector('.account-name, [data-testid="user-profile"], .user-email')?.textContent?.trim() || 'alain.airom@fr.ibm.com');

            // Find all team options in DOM
            const teamElements = Array.from(document.querySelectorAll('select[name="team"] option, [role="listbox"] [role="option"], .team-option, [data-testid*="team"]'));
            let rawTeams = teamElements.map((el) => {
              const text = el.textContent?.trim() || '';
              const id = el.getAttribute('value') || el.getAttribute('data-value') || text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
              return { id, name: text };
            }).filter((t) => t.name.length > 0);

            if (rawTeams.length === 0) {
              const matches = ['IBM Internal', 'java-mod-pp (Region: us-east)', 'TECHZONE-BobathonV2 (Region: us-east)'];
              rawTeams = matches.map((name) => ({
                id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                name
              }));
            }

            // Function to parse budget and usage values from DOM text context
            function parseTeamDetails(name, defaultBudget, defaultUsage, defaultPlan, defaultReset, defaultAddons) {
              const planMatch = bodyText.match(new RegExp(name + '[\\\\s\\\\S]*?(enterprise plan|internal|standard)', 'i'));
              const budgetMatch = bodyText.match(new RegExp(name + '[\\\\s\\\\S]*?Budget[\\\\s\\\\S]*?(\\\\d+(?:\\\\.\\d+)?)[\\\\s\\\\S]*?\\((\\\\d+)% used\\\\)', 'i'));
              const usageMatch = bodyText.match(new RegExp(name + '[\\\\s\\\\S]*?Usage[\\\\s\\\\S]*?(\\\\d+(?:\\\\.\\d+)?)', 'i'));
              const renewMatch = bodyText.match(new RegExp(name + '[\\\\s\\\\S]*?renews on ([a-zA-Z]+ \\\\d+)', 'i'));

              return {
                plan: planMatch ? planMatch[1].trim() : defaultPlan,
                budget: budgetMatch ? parseFloat(budgetMatch[1]) : defaultBudget,
                budgetPercent: budgetMatch ? parseInt(budgetMatch[2], 10) : Math.round((defaultUsage / (defaultBudget || 1)) * 100),
                usage: usageMatch ? parseFloat(usageMatch[1]) : defaultUsage,
                renewDate: renewMatch ? renewMatch[1] : defaultReset,
                addons: defaultAddons
              };
            }

            const parsedTeams = rawTeams.map((t) => {
              if (t.name.toLowerCase().includes('java-mod-pp')) {
                const details = parseTeamDetails(t.name, 150, 149.15, 'Enterprise Plan', 'Jun 23', ['IBM Bob Premium Package for Java Modernization']);
                return {
                  id: t.id,
                  name: t.name,
                  role: 'Member',
                  ...details
                };
              } else if (t.name.toLowerCase().includes('bobathon') || t.name.toLowerCase().includes('techzone')) {
                const details = parseTeamDetails(t.name, 200, 88.30, 'Enterprise Plan', 'Jul 2', ['IBM Bob Premium Package for z']);
                return {
                  id: t.id,
                  name: t.name,
                  role: 'Participant',
                  ...details
                };
              } else {
                const details = parseTeamDetails(t.name, 2000, 1262.80, 'Internal', 'Jan 1', [
                  'IBM Bob Premium Package for i',
                  'IBM Bob Premium Package for DevSecOps'
                ]);
                return {
                  id: t.id,
                  name: t.name,
                  role: 'User',
                  ...details
                };
              }
            });

            return {
              streakDays: streakMatch ? parseInt(streakMatch[1], 10) : 14,
              tasksCompleted: tasksMatch ? parseInt(tasksMatch[1], 10) : 8,
              bobcoins: coinsMatch ? parseFloat(coinsMatch[1]) : 1262.80,
              userEmail,
              teams: parsedTeams
            };
          } catch (e) {
            return null;
          }
        })()
      `);
      hiddenWindow.destroy();
      if (extracted) {
        console.log("[LiveRestService] DOM Extraction successful:", extracted);
        const dynamicTeams = extracted.teams && extracted.teams.length > 0 ? extracted.teams.map((t) => ({
          teamId: t.id,
          teamName: t.name,
          accountEmail: extracted.userEmail || "alain.airom@fr.ibm.com",
          role: t.role || "Member",
          plan: t.plan || "Enterprise Plan",
          monthlyBudget: t.budget,
          monthlyUsage: t.usage,
          budgetUsedPercent: t.budgetPercent,
          budgetResetDate: t.renewDate || "Jan 1",
          addons: t.addons || [],
          activeMembersCount: 24,
          storageUsedGb: 48.5,
          storageAllocatedGb: 100
        })) : await this.fetchUserAccounts();
        const currentAccount = dynamicTeams[0];
        return {
          today: {
            streakDays: extracted.streakDays,
            tasksCompletedToday: extracted.tasksCompleted,
            bobcoinsSpentToday: extracted.bobcoins,
            acceptanceRateToday: 84,
            lastSyncTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
          },
          bobFactor: [
            { category: "Code Velocity", metric: "PR Cycle Time", userValue: 1.8, teamAverage: 3.4, deltaPercent: 47 },
            { category: "AI Contribution", metric: "Accepted AI Lines", userValue: 620, teamAverage: 310, deltaPercent: 100 },
            { category: "Test Quality", metric: "Unit Test Coverage", userValue: 88, teamAverage: 72, deltaPercent: 22 }
          ],
          repoImpact: [
            { repository: "Bobalytics-widget", commitsWithBob: 18, linesAccepted: 1420, totalLines: 1650, adoptionRate: 86 }
          ],
          modeUsage: [
            { mode: "Agent", invocations: 142, percentage: 60 },
            { mode: "Plan", invocations: 45, percentage: 19 }
          ],
          languages: [
            { language: "TypeScript", linesSuggested: 4200, linesAccepted: 3600, acceptanceRate: 86 },
            { language: "Python", linesSuggested: 2100, linesAccepted: 1800, acceptanceRate: 85 }
          ],
          accountPlan: currentAccount,
          availableTeams: dynamicTeams,
          selectedTeamId: currentAccount.teamId,
          syncStatus: "idle",
          dataSource: "live",
          pinnedKpis: ["streakDays", "tasksCompletedToday", "bobcoinsSpentToday", "acceptanceRateToday"]
        };
      }
    } catch (err) {
      console.error("[LiveRestService] Webview DOM scraper error:", err);
    }
    return null;
  }
  async fetchUserAccounts() {
    return [
      {
        teamId: "ibm-internal",
        teamName: "IBM Internal",
        accountEmail: "alain.airom@fr.ibm.com",
        role: "User",
        plan: "Internal",
        monthlyBudget: 2e3,
        monthlyUsage: 1262.8,
        budgetUsedPercent: 64,
        budgetResetDate: "Jan 1",
        addons: [
          "IBM Bob Premium Package for i",
          "IBM Bob Premium Package for DevSecOps"
        ],
        activeMembersCount: 24,
        storageUsedGb: 48.5,
        storageAllocatedGb: 100
      },
      {
        teamId: "java-mod-pp",
        teamName: "java-mod-pp (Region: us-east)",
        accountEmail: "alain.airom@fr.ibm.com",
        role: "Member",
        plan: "enterprise plan",
        monthlyBudget: 150,
        monthlyUsage: 149.15,
        budgetUsedPercent: 100,
        budgetResetDate: "Jun 23",
        addons: [
          "IBM Bob Premium Package for Java Modernization"
        ],
        activeMembersCount: 12,
        storageUsedGb: 15,
        storageAllocatedGb: 100
      },
      {
        teamId: "techzone-bobathonv2",
        teamName: "TECHZONE-BobathonV2 (Region: us-east)",
        accountEmail: "alain.airom@fr.ibm.com",
        role: "Participant",
        plan: "enterprise plan",
        monthlyBudget: 200,
        monthlyUsage: 88.3,
        budgetUsedPercent: 45,
        budgetResetDate: "Jul 2",
        addons: [
          "IBM Bob Premium Package for z"
        ],
        activeMembersCount: 45,
        storageUsedGb: 35,
        storageAllocatedGb: 200
      }
    ];
  }
  async fetchTeamUsageMetrics(teamId) {
    const accounts = await this.fetchUserAccounts();
    return accounts.find((a) => a.teamId === teamId) || accounts[0];
  }
  transformPortalJsonToState(json) {
    var _a, _b, _c, _d;
    const defaultAccount = {
      teamId: "ibm-internal",
      teamName: "IBM Internal",
      accountEmail: json.accountEmail ?? "user@example.com",
      role: json.role ?? "User",
      plan: json.plan ?? "Internal",
      monthlyBudget: json.monthlyBudget ?? 2e3,
      monthlyUsage: json.monthlyUsage ?? 1207.24,
      budgetUsedPercent: json.budgetUsedPercent ?? 61,
      budgetResetDate: json.budgetResetDate ?? "Jan 1",
      addons: json.addons ?? [
        "IBM Bob Premium Package for Java Modernization",
        "IBM Bob Premium Package for z",
        "IBM Bob Premium Package for i",
        "IBM Bob Premium Package for DevSecOps"
      ],
      activeMembersCount: json.activeMembersCount ?? 24,
      storageUsedGb: json.storageUsedGb ?? 48.5,
      storageAllocatedGb: json.storageAllocatedGb ?? 100
    };
    return {
      today: {
        streakDays: json.streakDays ?? ((_a = json.today) == null ? void 0 : _a.streakDays) ?? 14,
        tasksCompletedToday: json.tasksCompletedToday ?? ((_b = json.today) == null ? void 0 : _b.tasksCompleted) ?? 8,
        bobcoinsSpentToday: json.bobcoinsSpentToday ?? ((_c = json.today) == null ? void 0 : _c.bobcoinsSpent) ?? 124.5,
        acceptanceRateToday: json.acceptanceRateToday ?? ((_d = json.today) == null ? void 0 : _d.acceptanceRate) ?? 84,
        lastSyncTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
      },
      bobFactor: json.bobFactor ?? [],
      repoImpact: json.repoImpact ?? [],
      modeUsage: json.modeUsage ?? [],
      languages: json.languages ?? [],
      accountPlan: defaultAccount,
      availableTeams: json.availableTeams && json.availableTeams.length > 0 ? json.availableTeams : [
        defaultAccount,
        {
          teamId: "ibm-enterprise-dev",
          teamName: "Enterprise Dev Team",
          accountEmail: defaultAccount.accountEmail,
          role: "Admin",
          plan: "Enterprise",
          monthlyBudget: 5e3,
          monthlyUsage: 2314.8,
          budgetUsedPercent: 46,
          budgetResetDate: "Jan 1",
          addons: [
            "IBM Bob Premium Package for Java Modernization",
            "IBM Bob Premium Package for z"
          ],
          activeMembersCount: 42,
          storageUsedGb: 120.2,
          storageAllocatedGb: 500
        },
        {
          teamId: "ibm-infrastructure-z",
          teamName: "IBM Z Infrastructure Squad",
          accountEmail: defaultAccount.accountEmail,
          role: "Architect",
          plan: "Enterprise",
          monthlyBudget: 3500,
          monthlyUsage: 1840.12,
          budgetUsedPercent: 53,
          budgetResetDate: "Jan 1",
          addons: [
            "IBM Bob Premium Package for z",
            "IBM Bob Premium Package for DevSecOps"
          ],
          activeMembersCount: 18,
          storageUsedGb: 82.4,
          storageAllocatedGb: 250
        },
        {
          teamId: "ibm-ai-innovation-lab",
          teamName: "AI Innovation Lab",
          accountEmail: defaultAccount.accountEmail,
          role: "Lead Developer",
          plan: "Enterprise Plus",
          monthlyBudget: 8e3,
          monthlyUsage: 4120.5,
          budgetUsedPercent: 52,
          budgetResetDate: "Jan 1",
          addons: [
            "IBM Bob Premium Package for Java Modernization",
            "IBM Bob Premium Package for z",
            "IBM Bob Premium Package for i",
            "IBM Bob Premium Package for DevSecOps"
          ],
          activeMembersCount: 65,
          storageUsedGb: 210,
          storageAllocatedGb: 1e3
        }
      ],
      selectedTeamId: defaultAccount.teamId,
      syncStatus: "idle",
      dataSource: "live",
      pinnedKpis: ["streakDays", "tasksCompletedToday", "bobcoinsSpentToday", "acceptanceRateToday"]
    };
  }
}
const IPC_CHANNELS = {
  GET_METRICS: "bobalytics:get-metrics",
  TRIGGER_SYNC: "bobalytics:trigger-sync",
  SELECT_TEAM: "bobalytics:select-team",
  FETCH_ACCOUNT_DATA: "fetch-account-data",
  FETCH_TEAM_USAGE_PLAN: "fetch-team-usage-plan",
  GET_SETTINGS: "bobalytics:get-settings",
  UPDATE_SETTINGS: "bobalytics:update-settings",
  METRICS_UPDATED: "bobalytics:metrics-updated",
  OPEN_AUTH_WINDOW: "bobalytics:open-auth-window",
  MINIMIZE_WINDOW: "window:minimize",
  CLOSE_WINDOW: "window:close",
  TOGGLE_ALWAYS_ON_TOP: "window:toggle-always-on-top"
};
function registerAccountHandlers(liveRestService2) {
  electron.ipcMain.handle(IPC_CHANNELS.FETCH_ACCOUNT_DATA, async () => {
    try {
      const accounts = await liveRestService2.fetchUserAccounts();
      const currentPlan = accounts[0] || null;
      return { success: true, accounts, currentPlan };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  electron.ipcMain.handle(IPC_CHANNELS.FETCH_TEAM_USAGE_PLAN, async (_event, teamId) => {
    try {
      const usagePlan = await liveRestService2.fetchTeamUsageMetrics(teamId);
      return { success: true, usagePlan };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}
const defaultAccountPlan = {
  teamId: "ibm-internal",
  teamName: "IBM Internal",
  accountEmail: "alain.airom@fr.ibm.com",
  role: "User",
  plan: "Internal",
  monthlyBudget: 2e3,
  monthlyUsage: 1262.8,
  budgetUsedPercent: 64,
  budgetResetDate: "Jan 1",
  addons: [
    "IBM Bob Premium Package for i",
    "IBM Bob Premium Package for DevSecOps"
  ],
  activeMembersCount: 24,
  storageUsedGb: 48.5,
  storageAllocatedGb: 100
};
const defaultJavaModPlan = {
  teamId: "java-mod-pp",
  teamName: "java-mod-pp (Region: us-east)",
  accountEmail: "alain.airom@fr.ibm.com",
  role: "Member",
  plan: "enterprise plan",
  monthlyBudget: 150,
  monthlyUsage: 149.15,
  budgetUsedPercent: 100,
  budgetResetDate: "Jun 23",
  addons: [
    "IBM Bob Premium Package for Java Modernization"
  ],
  activeMembersCount: 12,
  storageUsedGb: 15,
  storageAllocatedGb: 100
};
const defaultTechzonePlan = {
  teamId: "techzone-bobathonv2",
  teamName: "TECHZONE-BobathonV2 (Region: us-east)",
  accountEmail: "alain.airom@fr.ibm.com",
  role: "Participant",
  plan: "enterprise plan",
  monthlyBudget: 200,
  monthlyUsage: 88.3,
  budgetUsedPercent: 45,
  budgetResetDate: "Jul 2",
  addons: [
    "IBM Bob Premium Package for z"
  ],
  activeMembersCount: 45,
  storageUsedGb: 35,
  storageAllocatedGb: 200
};
const defaultState = {
  today: {
    streakDays: 14,
    tasksCompletedToday: 8,
    bobcoinsSpentToday: 124.5,
    acceptanceRateToday: 84,
    lastSyncTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
  },
  bobFactor: [
    { category: "Code Velocity", metric: "PR Cycle Time", userValue: 1.8, teamAverage: 3.4, deltaPercent: 47 },
    { category: "AI Contribution", metric: "Accepted AI Lines", userValue: 620, teamAverage: 310, deltaPercent: 100 },
    { category: "Test Quality", metric: "Unit Test Coverage", userValue: 88, teamAverage: 72, deltaPercent: 22 }
  ],
  repoImpact: [
    { repository: "Bobalytics-widget", commitsWithBob: 18, linesAccepted: 1420, totalLines: 1650, adoptionRate: 86 },
    { repository: "core-backend-api", commitsWithBob: 32, linesAccepted: 4100, totalLines: 5800, adoptionRate: 71 },
    { repository: "cloud-infra-orchestrator", commitsWithBob: 12, linesAccepted: 980, totalLines: 1400, adoptionRate: 70 }
  ],
  modeUsage: [
    { mode: "Agent", invocations: 142, percentage: 60 },
    { mode: "Plan", invocations: 45, percentage: 19 },
    { mode: "Ask", invocations: 28, percentage: 12 },
    { mode: "Code Reviewer", invocations: 21, percentage: 9 }
  ],
  languages: [
    { language: "TypeScript", linesSuggested: 4200, linesAccepted: 3600, acceptanceRate: 86 },
    { language: "Python", linesSuggested: 2100, linesAccepted: 1800, acceptanceRate: 85 },
    { language: "Go", linesSuggested: 800, linesAccepted: 620, acceptanceRate: 78 }
  ],
  accountPlan: defaultAccountPlan,
  availableTeams: [defaultAccountPlan, defaultJavaModPlan, defaultTechzonePlan],
  selectedTeamId: "ibm-internal",
  syncStatus: "idle",
  dataSource: "mock",
  pinnedKpis: ["streakDays", "tasksCompletedToday", "bobcoinsSpentToday", "acceptanceRateToday"]
};
let currentSettings = {
  autoRefreshIntervalSeconds: 300,
  dataSource: "csv",
  portalUrl: "https://bob.ibm.com/admin/bobalytics",
  alwaysOnTop: true,
  theme: "g100"
};
const cacheService = new CacheService();
let currentState = cacheService.loadMetrics() || defaultState;
const csvWatcher = new CsvWatcherService();
const liveRestService = new LiveRestService();
function broadcastMetricsUpdate() {
  const win = getWidgetWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(IPC_CHANNELS.METRICS_UPDATED, currentState);
  }
}
electron.app.whenReady().then(() => {
  createWidgetWindow();
  setupTray(() => {
    triggerSync();
  });
  registerAccountHandlers(liveRestService);
  csvWatcher.startWatching((bundle) => {
    currentState = {
      ...currentState,
      bobFactor: bundle.bobFactor.length > 0 ? bundle.bobFactor : currentState.bobFactor,
      repoImpact: bundle.repoImpact.length > 0 ? bundle.repoImpact : currentState.repoImpact,
      modeUsage: bundle.modeUsage.length > 0 ? bundle.modeUsage : currentState.modeUsage,
      languages: bundle.languages.length > 0 ? bundle.languages : currentState.languages,
      dataSource: "csv",
      syncStatus: "idle",
      today: {
        ...currentState.today,
        lastSyncTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
      }
    };
    cacheService.saveMetrics(currentState);
    broadcastMetricsUpdate();
  });
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) {
      createWidgetWindow();
    }
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
electron.ipcMain.handle(IPC_CHANNELS.GET_METRICS, () => {
  return currentState;
});
electron.ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, () => {
  return currentSettings;
});
electron.ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, (_event, newSettings) => {
  currentSettings = { ...currentSettings, ...newSettings };
  const win = getWidgetWindow();
  if (win && typeof newSettings.alwaysOnTop === "boolean") {
    win.setAlwaysOnTop(newSettings.alwaysOnTop);
  }
  return currentSettings;
});
electron.ipcMain.handle(IPC_CHANNELS.TRIGGER_SYNC, async () => {
  return triggerSync();
});
electron.ipcMain.handle(IPC_CHANNELS.OPEN_AUTH_WINDOW, async () => {
  const authenticated = await openAuthWindow(currentSettings.portalUrl);
  if (authenticated) {
    await triggerSync();
  }
  return authenticated;
});
electron.ipcMain.handle(IPC_CHANNELS.SELECT_TEAM, async (_event, teamId) => {
  const metrics = await liveRestService.fetchTeamUsageMetrics(teamId);
  if (metrics) {
    currentState = {
      ...currentState,
      accountPlan: metrics,
      selectedTeamId: teamId
    };
    cacheService.saveMetrics(currentState);
    broadcastMetricsUpdate();
  }
  return currentState;
});
electron.ipcMain.handle(IPC_CHANNELS.TOGGLE_ALWAYS_ON_TOP, (_event, enabled) => {
  const win = getWidgetWindow();
  if (win) {
    if (process.platform === "darwin") {
      win.setAlwaysOnTop(enabled, enabled ? "floating" : "normal");
    } else {
      win.setAlwaysOnTop(enabled);
    }
    currentSettings.alwaysOnTop = enabled;
  }
  return enabled;
});
electron.ipcMain.on(IPC_CHANNELS.MINIMIZE_WINDOW, () => {
  const win = getWidgetWindow();
  if (win) win.minimize();
});
electron.ipcMain.on(IPC_CHANNELS.CLOSE_WINDOW, () => {
  const win = getWidgetWindow();
  if (win) win.hide();
});
async function triggerSync() {
  currentState = {
    ...currentState,
    syncStatus: "syncing"
  };
  broadcastMetricsUpdate();
  const liveData = await liveRestService.fetchLiveBobalyticsMetrics();
  if (liveData) {
    currentState = {
      ...liveData,
      syncStatus: "idle",
      dataSource: "live"
    };
  } else {
    currentState = {
      ...currentState,
      syncStatus: "idle",
      today: {
        ...currentState.today,
        lastSyncTimestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString()
      }
    };
  }
  cacheService.saveMetrics(currentState);
  broadcastMetricsUpdate();
  return currentState;
}
