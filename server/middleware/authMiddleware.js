const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'skillledger_dev_secret_change_in_prod';

function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireCoordinator(req, res, next) {
  if (!req.user || req.user.role !== 'coordinator') {
    return res.status(403).json({ error: 'Coordinator privileges required' });
  }
  return next();
}

module.exports = { signToken, authenticate, requireCoordinator };
