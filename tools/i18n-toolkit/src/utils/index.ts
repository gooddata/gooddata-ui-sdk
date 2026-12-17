// (C) 2020-2026 GoodData Corporation

import * as fs from "node:fs";
import util from "node:util";

export const readFile = util.promisify(fs.readFile);
