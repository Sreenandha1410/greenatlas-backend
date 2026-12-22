const DB = process.env.DB_TYPE || 'pg';

const SUPPORTED = ['pg', 'mysql', 'mongodb'];
if (!SUPPORTED.includes(DB)) {
  throw new Error(`Unsupported DB_TYPE: "${DB}". Supported: ${SUPPORTED.join(', ')}.`);
}

const treeRepo = require(`./${DB}/treeRepo`);
const speciesRepo = require(`./${DB}/speciesRepo`);
const areaRepo = require(`./${DB}/areaRepo`);
const userRepo = require(`./${DB}/userRepo`);
const boardRepo = require(`./${DB}/boardRepo`);

const mongoExtras =
  DB === 'mongodb'
    ? {
        complaintRepo: require('./mongodb/complaintRepo'),
        imageRepo: require('./mongodb/imageRepo'),
        locationHistoryRepo: require('./mongodb/locationHistoryRepo'),
        exportRepo: require('./mongodb/exportRepo'),
      }
    : {};

module.exports = {
  treeRepo,
  speciesRepo,
  areaRepo,
  userRepo,
  boardRepo,
  ...mongoExtras,
};
