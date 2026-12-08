const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

const User = require('../models/User');
const Skill = require('../models/Skill');
const Session = require('../models/Session');
const CreditLedger = require('../models/CreditLedger');
const Dispute = require('../models/Dispute');

const DATA_FILE = path.join(__dirname, '..', 'data', 'store.json');

let useMongo = false;

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function loadStore() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { users: [], skills: [], sessions: [], ledger: [], disputes: [] };
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function saveStore(store) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function matchesQuery(doc, query = {}) {
  return Object.entries(query).every(([key, val]) => {
    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      if ('$in' in val) return val.$in.map(String).includes(String(doc[key]));
      if ('$ne' in val) return String(doc[key]) !== String(val.$ne);
    }
    if (key === '$or' && Array.isArray(val)) {
      return val.some((sub) => matchesQuery(doc, sub));
    }
    return String(doc[key]) === String(val);
  });
}

function createJsonCollection(name) {
  return {
    async find(query = {}) {
      const store = loadStore();
      return store[name].filter((d) => matchesQuery(d, query));
    },
    async findOne(query = {}) {
      const store = loadStore();
      return store[name].find((d) => matchesQuery(d, query)) || null;
    },
    async findById(id) {
      const store = loadStore();
      return store[name].find((d) => String(d._id) === String(id)) || null;
    },
    async create(data) {
      const store = loadStore();
      const now = new Date().toISOString();
      const doc = {
        _id: data._id || generateId(),
        ...data,
        createdAt: data.createdAt || now,
        updatedAt: now,
      };
      store[name].push(doc);
      saveStore(store);
      return doc;
    },
    async updateById(id, updates) {
      const store = loadStore();
      const idx = store[name].findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      store[name][idx] = {
        ...store[name][idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      saveStore(store);
      return store[name][idx];
    },
    async count(query = {}) {
      const store = loadStore();
      return store[name].filter((d) => matchesQuery(d, query)).length;
    },
  };
}

function createMongooseCollection(Model) {
  return {
    async find(query = {}) {
      return Model.find(query).lean();
    },
    async findOne(query = {}) {
      return Model.findOne(query).lean();
    },
    async findById(id) {
      return Model.findById(id).lean();
    },
    async create(data) {
      const created = await Model.create(data);
      return created.toObject();
    },
    async updateById(id, updates) {
      return Model.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    },
    async count(query = {}) {
      return Model.countDocuments(query);
    },
  };
}

const jsonCollections = {
  users: createJsonCollection('users'),
  skills: createJsonCollection('skills'),
  sessions: createJsonCollection('sessions'),
  ledger: createJsonCollection('ledger'),
  disputes: createJsonCollection('disputes'),
};

const mongoCollections = {
  users: createMongooseCollection(User),
  skills: createMongooseCollection(Skill),
  sessions: createMongooseCollection(Session),
  ledger: createMongooseCollection(CreditLedger),
  disputes: createMongooseCollection(Dispute),
};

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      useMongo = true;
      console.log('Connected to MongoDB via Mongoose');
      return;
    } catch (err) {
      console.warn('MongoDB unreachable, falling back to local JSON persistence:', err.message);
    }
  } else {
    console.log('Using local JSON-backed persistence (set MONGO_URI to use MongoDB)');
  }
  useMongo = false;
}

const db = {
  get users() {
    return useMongo ? mongoCollections.users : jsonCollections.users;
  },
  get skills() {
    return useMongo ? mongoCollections.skills : jsonCollections.skills;
  },
  get sessions() {
    return useMongo ? mongoCollections.sessions : jsonCollections.sessions;
  },
  get ledger() {
    return useMongo ? mongoCollections.ledger : jsonCollections.ledger;
  },
  get disputes() {
    return useMongo ? mongoCollections.disputes : jsonCollections.disputes;
  },
  isMongo: () => useMongo,
};

module.exports = { connectDB, db };
