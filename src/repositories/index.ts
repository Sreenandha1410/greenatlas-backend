const DB = process.env.DB_TYPE || 'pg';

const SUPPORTED = ['pg', 'mysql', 'mongodb'];
if (!SUPPORTED.includes(DB)) {
  throw new Error(`Unsupported DB_TYPE: "${DB}". Supported: ${SUPPORTED.join(', ')}.`);
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const treeRepo = require(`./${DB}/treeRepo`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const speciesRepo = require(`./${DB}/speciesRepo`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const areaRepo = require(`./${DB}/areaRepo`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const userRepo = require(`./${DB}/userRepo`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const boardRepo = require(`./${DB}/boardRepo`);

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const complaintRepo = DB === 'mongodb' ? require('./mongodb/complaintRepo') : undefined;
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const imageRepo = DB === 'mongodb' ? require('./mongodb/imageRepo') : undefined;
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const locationHistoryRepo = DB === 'mongodb' ? require('./mongodb/locationHistoryRepo') : undefined;
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const exportRepo = DB === 'mongodb' ? require('./mongodb/exportRepo') : undefined;
