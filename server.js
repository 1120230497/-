const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
const fs = require('fs');

const DATA_FILE = path.join(__dirname, 'data.json');

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return { users: [], medals: { count: 2 } };
  }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

const app = express();
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(session({ secret: 'keyboard cat', resave: false, saveUninitialized: false }));

// ensure default data
let data = readData();
if (!data.users || data.users.length === 0) {
  data.users = [
    { username: 'WENDY666', password: 'zhudi666', role: 'admin' },
    { username: 'user1', password: 'pass1', role: 'user' }
  ];
}
if (!data.medals) data.medals = { count: 2 };
writeData(data);

function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.redirect('/login');
}

app.get('/', requireLogin, (req, res) => {
  const data = readData();
  res.render('index', { user: req.session.user, medals: data.medals.count });
});

app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const data = readData();
  const u = data.users.find(x => x.username === username && x.password === password);
  if (!u) return res.render('login', { error: '账号或密码错误' });
  req.session.user = { username: u.username, role: u.role };
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.post('/medal/change', requireLogin, (req, res) => {
  const { delta } = req.body;
  const change = parseInt(delta, 10) || 0;
  const data = readData();
  // only admin can set arbitrarily, normal user can add/remove but not below 0
  if (req.session.user.role !== 'admin' && change < 0 && data.medals.count + change < 0) {
    return res.status(400).send('不能减少到负数');
  }
  data.medals.count = Math.max(0, data.medals.count + change);
  writeData(data);
  res.redirect('/');
});

app.get('/admin', requireLogin, (req, res) => {
  if (req.session.user.role !== 'admin') return res.status(403).send('无权限');
  const data = readData();
  res.render('admin', { user: req.session.user, medals: data.medals.count, users: data.users });
});

app.post('/admin/user/add', requireLogin, (req, res) => {
  if (req.session.user.role !== 'admin') return res.status(403).send('无权限');
  const { username, password, role } = req.body;
  const data = readData();
  if (data.users.find(u => u.username === username)) return res.status(400).send('用户已存在');
  data.users.push({ username, password, role: role || 'user' });
  writeData(data);
  res.redirect('/admin');
});

app.post('/admin/medal/set', requireLogin, (req, res) => {
  if (req.session.user.role !== 'admin') return res.status(403).send('无权限');
  const { count } = req.body;
  const c = Math.max(0, parseInt(count, 10) || 0);
  const data = readData();
  data.medals.count = c;
  writeData(data);
  res.redirect('/admin');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server started on port', PORT));
