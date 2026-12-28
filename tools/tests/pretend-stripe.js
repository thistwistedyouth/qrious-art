#!/usr/bin/env node
// A PRETEND STRIPE, for the tests of the run `paying` (docs/ideas/paying.md). Not a test itself, and never uploaded.
// ON THIS COMPUTER ONLY: it listens on 127.0.0.1 and stands in for Stripe's server, so that the site's program
// can be tried with made-up people, with no key, no card and no money. It knows only the few things the site's
// program asks of Stripe, shaped the way Stripe's own pages describe them (each is "to be proved in test mode"):
//   POST   /v1/checkout/sessions          a payment is started: answers {id, url}
//   GET    /v1/subscriptions/<id>         the membership as Stripe has it now
//   DELETE /v1/subscriptions/<id>         the membership is stopped at once
//   POST   /v1/billing_portal/sessions    "Manage my membership": answers {url}
// and it sends the site Stripe's messages, signed as Stripe signs them (the header Stripe-Signature: t=<the time>,
// v1=<HMAC-SHA256 of "<the time>.<the message>" with the signing secret>).
//
//   node tools/tests/pretend-stripe.js <port> <folder>
// <folder>/pretend.json says what it is given, all made up by the test on each run and never kept:
//   {"key": the secret key the site must show, "hook": the signing secret, "hookUrl": where the site listens,
//    "one": the reference of the one-sketchbook price, "family": the reference of the family price}
// It writes every question it is asked into <folder>/stripe-log.txt (the fields, never the key), so a test can
// prove what the site did and did not hand over.
// A TEST DRIVES IT through POST /_do with JSON: {"do": "pay", "cs": "<session>"} and the others below.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const port = Number(process.argv[2]), dir = process.argv[3];
if (!port || !dir) { console.error('node tools/tests/pretend-stripe.js <port> <folder>'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'pretend.json'), 'utf8'));
const LOG = path.join(dir, 'stripe-log.txt');
const here = 'http://127.0.0.1:' + port;
const S = { sessions: {}, subs: {}, portals: [], down: false, basil: false, n: 0 };
const id = pre => pre + '_' + crypto.randomBytes(9).toString('hex');
const now = () => Math.floor(Date.now() / 1000);
const YEAR = 365 * 86400;
const log = line => fs.appendFileSync(LOG, line + '\n');

// Stripe is sent a form, with names like line_items[0][price]. Kept flat here: the names as they were sent.
function form(body) {
  const out = {};
  String(body).split('&').filter(Boolean).forEach(p => {
    const i = p.indexOf('='), k = decodeURIComponent((i < 0 ? p : p.slice(0, i)).replace(/\+/g, ' '));
    out[k] = decodeURIComponent((i < 0 ? '' : p.slice(i + 1)).replace(/\+/g, ' '));
  });
  return out;
}
// The membership as Stripe would say it. With "basil" on, the day a year ends is said on the item only, as
// Stripe's newer shape says it; otherwise on the membership itself as well.
function subOut(s) {
  const o = { id: s.id, object: 'subscription', customer: s.customer, status: s.status,
    cancel_at_period_end: s.cancel_at_period_end, cancel_at: s.cancel_at || null, canceled_at: s.canceled_at || null,
    ended_at: s.ended_at || null, metadata: { ref: s.ref },
    items: { object: 'list', data: [{ id: s.item, object: 'subscription_item', price: { id: s.price, object: 'price' },
      current_period_start: s.start, current_period_end: s.end }] } };
  if (!S.basil) { o.current_period_start = s.start; o.current_period_end = s.end; }
  return o;
}
function sign(body, how) {
  const t = how === 'old' ? now() - 3600 : now();
  const secret = how === 'bad' ? 'whsec' + '_' + 'not-the-secret-at-all' : cfg.hook;
  return 't=' + t + ',v1=' + crypto.createHmac('sha256', secret).update(t + '.' + body).digest('hex');
}
// One message to the site. Answers with the site's own answer: {code, body}.
function send(type, object, how) {
  const body = JSON.stringify({ id: id('evt'), object: 'event', api_version: S.basil ? '2025-03-31.basil' : '2024-06-20',
    created: now(), livemode: false, type, data: { object } });
  const u = new URL(cfg.hookUrl), head = { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'User-Agent': 'Stripe/1.0 (pretend)' };
  if (how !== 'none') head['Stripe-Signature'] = sign(body, how);
  return new Promise(done => {
    const r = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: 'POST', headers: head }, res => {
      let b = ''; res.on('data', d => { b += d; }); res.on('end', () => done({ code: res.statusCode, body: b, cookie: res.headers['set-cookie'] || null }));
    });
    r.on('error', e => done({ code: 0, body: String(e.message) }));
    r.end(body);
  });
}
const sessionOut = c => ({ id: c.id, object: 'checkout.session', mode: 'subscription', status: c.done ? 'complete' : 'open',
  payment_status: c.done ? 'paid' : 'unpaid', client_reference_id: c.ref, customer: c.customer || null, subscription: c.sub || null });

// What a test may ask it to do.
async function act(j) {
  const s = j.sub ? S.subs[j.sub] : null;
  switch (j.do) {
    case 'pay': {   // the person pays on Stripe's page: a member and a membership are made, and the site is told
      const c = S.sessions[j.cs];
      if (!c) return { error: 'no such session' };
      if (!c.done) {
        c.done = true; c.customer = id('cus'); c.sub = id('sub');
        S.subs[c.sub] = { id: c.sub, item: id('si'), customer: c.customer, status: 'active', cancel_at_period_end: false,
          price: c.price, ref: c.ref, start: now(), end: now() + YEAR, charge: id('ch') };
      }
      const told = j.tell === false ? null : await send('checkout.session.completed', sessionOut(c), j.signed);
      return { cs: c.id, sub: c.sub, cus: c.customer, back: c.success_url, told };
    }
    case 'set':     // change what Stripe holds, without telling the site
      if (!s) return { error: 'no such membership' };
      ['status', 'cancel_at_period_end', 'price', 'end', 'start', 'ended_at', 'canceled_at', 'cancel_at'].forEach(k => { if (k in j) s[k] = j[k]; });
      return { sub: subOut(s) };
    case 'tell': {  // tell the site about a membership as it is now (or, with "was", as it once was: an old message)
      if (!s) return { error: 'no such membership' };
      const o = Object.assign(subOut(s), j.was || {});
      return { told: await send(j.type || 'customer.subscription.updated', o, j.signed) };
    }
    case 'again': { // the very same message a second time (Stripe sends one again when it is unsure it arrived)
      const c = S.sessions[j.cs];
      if (!c) return { error: 'no such session' };
      return { told: await send('checkout.session.completed', sessionOut(c), j.signed) };
    }
    case 'refund':  // Clive gives a payment back in Stripe: the site is told the charge was refunded
      if (!s) return { error: 'no such membership' };
      return { told: await send('charge.refunded', { id: s.charge, object: 'charge', customer: s.customer, refunded: j.part !== true, amount: 1200, amount_refunded: j.part === true ? 300 : 1200 }, j.signed) };
    case 'raw':     // any message at all, signed properly: for what the site must shrug off
      return { told: await send(j.type, j.object || {}, j.signed) };
    case 'down': S.down = !!j.down; return { down: S.down };
    case 'basil': S.basil = !!j.basil; return { basil: S.basil };
    case 'state': return { sessions: S.sessions, subs: S.subs, portals: S.portals };
  }
  return { error: 'not a thing this pretend Stripe does' };
}

http.createServer((req, res) => {
  let body = '';
  req.on('data', d => { body += d; });
  req.on('end', async () => {
    const u = new URL(req.url, here), p = u.pathname;
    const json = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (p === '/_do' && req.method === 'POST') { let j = {}; try { j = JSON.parse(body); } catch (e) {} return json(200, await act(j)); }
    // The page a person would pay on. It says plainly what it is. (A test in a browser taps its one button.)
    let m = p.match(/^\/pay\/(cs_[a-f0-9]+)(\/done|\/back)?$/);
    if (m && S.sessions[m[1]]) {
      const c = S.sessions[m[1]];
      if (m[2] === '/done') { await act({ do: 'pay', cs: c.id }); res.writeHead(303, { Location: c.success_url }); return res.end(); }
      if (m[2] === '/back') { res.writeHead(303, { Location: c.cancel_url }); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<!doctype html><title>Pretend Stripe</title><h1>PRETEND STRIPE: no money moves</h1><p>This page stands in for Stripe on a test computer.</p>'
        + '<p><a id="pay" href="/pay/' + c.id + '/done">Pay (pretend)</a> <a id="back" href="/pay/' + c.id + '/back">Go back without paying</a></p>');
    }
    m = p.match(/^\/portal\/(bps_[a-f0-9]+)$/);
    if (m) {
      const po = S.portals.find(x => x.id === m[1]);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<!doctype html><title>Pretend Stripe</title><h1>PRETEND STRIPE: manage a membership</h1><p><a id="back" href="' + (po ? po.return_url : '/') + '">Back to the site</a></p>');
    }
    if (!p.startsWith('/v1/')) return json(404, { error: { message: 'no such page' } });
    // From here on it is the site's program asking. It must show the key, and what it sends is written down.
    const keyOk = req.headers.authorization === 'Bearer ' + cfg.key;
    const f = form(body);
    log(JSON.stringify({ n: ++S.n, method: req.method, path: p, key: keyOk ? 'right' : 'wrong', fields: f }));
    if (S.down) return json(500, { error: { message: 'pretend Stripe is not answering' } });
    if (!keyOk) return json(401, { error: { message: 'Invalid API Key provided' } });
    if (p === '/v1/checkout/sessions' && req.method === 'POST') {
      const price = f['line_items[0][price]'];
      if (f.mode !== 'subscription' || (price !== cfg.one && price !== cfg.family) || !f.success_url || !f.cancel_url || !f.client_reference_id) return json(400, { error: { message: 'a field is missing or wrong' } });
      const c = { id: id('cs'), price, ref: f.client_reference_id, metaRef: f['subscription_data[metadata][ref]'] || '', success_url: f.success_url, cancel_url: f.cancel_url, done: false };
      if (c.metaRef !== c.ref) return json(400, { error: { message: 'the membership was not given the reference' } });
      S.sessions[c.id] = c;
      return json(200, Object.assign(sessionOut(c), { url: here + '/pay/' + c.id }));
    }
    m = p.match(/^\/v1\/subscriptions\/(sub_[a-f0-9]+)$/);
    if (m) {
      const s = S.subs[m[1]];
      if (!s) return json(404, { error: { message: 'No such subscription' } });
      if (req.method === 'DELETE') { if (s.status !== 'canceled') { s.status = 'canceled'; s.canceled_at = now(); s.ended_at = now(); } return json(200, subOut(s)); }
      if (req.method === 'GET') return json(200, subOut(s));
    }
    if (p === '/v1/billing_portal/sessions' && req.method === 'POST') {
      if (!f.customer || !f.return_url) return json(400, { error: { message: 'a field is missing' } });
      const po = { id: id('bps'), customer: f.customer, return_url: f.return_url };
      S.portals.push(po);
      return json(200, { id: po.id, object: 'billing_portal.session', customer: po.customer, url: here + '/portal/' + po.id });
    }
    return json(404, { error: { message: 'not a thing this pretend Stripe knows' } });
  });
}).listen(port, '127.0.0.1', () => { fs.writeFileSync(path.join(dir, 'pretend.ready'), String(process.pid)); });
