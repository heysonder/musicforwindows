#!/usr/bin/env node
// Makes an Apple Music developer token from your MusicKit key. The .p8 key never leaves this Mac.
// node tools/make-token.mjs --key ~/Downloads/AuthKey_XXXXXXXXXX.p8 --team TEAMID1234 [--kid KEYID12345] [--days 30] [--out token.txt]
import { readFileSync, writeFileSync } from 'node:fs';
import { sign, createPrivateKey } from 'node:crypto';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({ options: { key: { type: 'string' }, team: { type: 'string' }, kid: { type: 'string' }, days: { type: 'string', default: '30' }, out: { type: 'string', default: 'token.txt' } } });
const fail = m => { console.error(m); process.exit(1); };
if (!a.key || !a.team) fail('Needs --key (the .p8 file) and --team (your 10-character Team ID).');
const kid = a.kid ?? basename(a.key).match(/AuthKey_([A-Z0-9]{10})\.p8$/)?.[1];
if (!kid) fail('Could not read the Key ID from the file name. Pass it with --kid.');
if (!/^[A-Z0-9]{10}$/.test(a.team) || !/^[A-Z0-9]{10}$/.test(kid)) fail('Team ID and Key ID are each 10 capital letters and numbers.');
const days = Number(a.days);
if (!(days > 0 && days <= 180)) fail('--days must be between 1 and 180. Apple allows six months at most.');

const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const iat = Math.floor(Date.now() / 1000);
const body = `${b64({ alg: 'ES256', kid })}.${b64({ iss: a.team, iat, exp: iat + days * 86400 })}`;
const sig = sign('sha256', Buffer.from(body), { key: createPrivateKey(readFileSync(a.key)), dsaEncoding: 'ieee-p1363' }).toString('base64url');
const token = `${body}.${sig}`;
writeFileSync(a.out, token, { mode: 0o600 });
console.log(`Wrote ${a.out}. It works for ${days} days.`);
const r = await fetch('https://api.music.apple.com/v1/test', { headers: { Authorization: `Bearer ${token}` } }).catch(e => ({ status: e.message }));
console.log(r.status === 200 ? 'Apple accepted the token.' : `Apple did not accept the token (${r.status}). Check the Team ID and that the key has MusicKit turned on.`);
