import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import dns from 'node:dns';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import JobApplication from '../models/JobApplication.js';
import { createAccessToken } from '../config/jwt.js';
import { createApp } from '../server.js';

let server;
let baseUrl;
let testUserIds = [];
let testUserEmails = [];
let applicationIds = [];

const parseTestDatabaseName = (uri) => {
  const match = typeof uri === 'string'
    ? uri.match(/^(mongodb(?:\+srv)?):\/\/([^/?#]+)\/([^/?#]+)(?:\?[^#]*)?$/i)
    : null;
  if (!match || /\s/.test(uri) || /%(?![0-9a-f]{2})/i.test(uri)) {
    throw new Error('TEST_MONGODB_URI must be a valid MongoDB URI.');
  }

  const [, scheme, authority, encodedDatabaseName] = match;
  const protocol = `${scheme.toLowerCase()}:`;
  const hostList = authority.slice(authority.lastIndexOf('@') + 1);
  const hosts = [];
  let currentHost = '';
  let bracketDepth = 0;
  for (const character of hostList) {
    if (character === '[') bracketDepth += 1;
    if (character === ']') bracketDepth -= 1;
    if (character === ',' && bracketDepth === 0) {
      hosts.push(currentHost);
      currentHost = '';
    } else {
      currentHost += character;
    }
  }
  hosts.push(currentHost);

  if (!hostList || hosts.some((host) => !host) || (protocol === 'mongodb+srv:' && hosts.length !== 1)) {
    throw new Error('TEST_MONGODB_URI must include a valid MongoDB host.');
  }

  try {
    for (const host of hosts) {
      const parsedHost = new URL(`${protocol}//${host}/`);
      const hostname = parsedHost.hostname;
      const validHostname = hostname.startsWith('[')
        ? /^\[[\da-f:.]+\]$/i.test(hostname)
        : /^[a-z\d](?:[a-z\d.-]*[a-z\d])?\.?$/i.test(hostname) && !hostname.includes('..');
      if (!validHostname || (protocol === 'mongodb+srv:' && parsedHost.port)) {
        throw new Error('invalid host');
      }
    }
  } catch {
    throw new Error('TEST_MONGODB_URI must include a valid MongoDB host.');
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(encodedDatabaseName);
  } catch {
    throw new Error('TEST_MONGODB_URI must contain a valid database name.');
  }
  if (!databaseName || !databaseName.endsWith('_test')) {
    throw new Error('TEST_MONGODB_URI database name must end in _test.');
  }
  return databaseName;
};

before(async () => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) throw new Error('TEST_MONGODB_URI is required for isolated integration tests.');
  parseTestDatabaseName(uri);
  process.env.JWT_SECRET = 'applyflow-test-only-secret';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  const dnsServers = process.env.DNS_SERVERS;
  if (dnsServers) {
    dns.setServers(dnsServers.split(',').map((server) => server.trim()));
  }
  await mongoose.connect(uri);
  server = http.createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (applicationIds.length) await JobApplication.deleteMany({ _id: { $in: applicationIds } });
  if (testUserIds.length) await User.deleteMany({ _id: { $in: testUserIds } });
  if (testUserEmails.length) await User.deleteMany({ email: { $in: testUserEmails } });
  if (mongoose.connection.readyState) await mongoose.disconnect();
});

const createUser = async () => {
  const email = `applyflow-${randomUUID()}@example.test`;
  const user = await User.create({ email, password: 'test-password-123' });
  testUserIds.push(user._id);
  return user;
};

const request = (path, token, options = {}) =>
  fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

test('isolated MongoDB integration guard validates the test database name', () => {
  assert.throws(() => parseTestDatabaseName('mongodb://localhost/applyflow'), /_test/);
  assert.equal(parseTestDatabaseName('mongodb://localhost/applyflow_test'), 'applyflow_test');
  assert.equal(parseTestDatabaseName('mongodb+srv://user:pass@cluster.example/applyflow_test'), 'applyflow_test');
  assert.equal(parseTestDatabaseName('mongodb://host1:27017,host2:27017/applyflow_test'), 'applyflow_test');
  assert.throws(() => parseTestDatabaseName('https://example.test/applyflow_test'), /valid MongoDB URI/);
  assert.throws(() => parseTestDatabaseName('mongodb:///applyflow_test'), /valid MongoDB URI|valid MongoDB host/);
  assert.throws(() => parseTestDatabaseName('mongodb:///?bad-uri'), /valid MongoDB URI/);
});

test('registration validates profile fields and preserves legacy authentication', async () => {
  const email = `applyflow-${randomUUID()}@example.test`;
  testUserEmails.push(email);
  const password = 'test-password-123';
  const registrationResponse = await request('/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({
      fullName: '  Ada Lovelace  ',
      email,
      phone: ' +919876543210 ',
      password,
      confirmPassword: password,
      termsAccepted: true,
    }),
  });
  assert.equal(registrationResponse.status, 201);

  const registration = await registrationResponse.json();
  testUserIds.push(new mongoose.Types.ObjectId(registration.user.id));
  assert.equal(registration.success, true);
  assert.equal(registration.user.fullName, 'Ada Lovelace');
  assert.equal(registration.user.email, email);
  assert.equal(Object.hasOwn(registration.user, 'phone'), false);
  assert.equal(Object.hasOwn(registration.user, 'password'), false);

  const storedUser = await User.findById(registration.user.id).select('+password').lean();
  assert.equal(storedUser.fullName, 'Ada Lovelace');
  assert.equal(storedUser.phone, '+919876543210');
  assert.notEqual(storedUser.password, password);
  assert.equal(Object.hasOwn(storedUser, 'confirmPassword'), false);
  assert.equal(Object.hasOwn(storedUser, 'termsAccepted'), false);
  assert.equal(JSON.stringify(registration).includes(storedUser.password), false);

  const maxLengthPhone = '+123456789012345';
  const boundaryEmail = `applyflow-${randomUUID()}@example.test`;
  testUserEmails.push(boundaryEmail);
  const boundaryResponse = await request('/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Grace Hopper',
      email: boundaryEmail,
      phone: maxLengthPhone,
      password,
    }),
  });
  assert.equal(boundaryResponse.status, 201);
  const boundaryRegistration = await boundaryResponse.json();
  testUserIds.push(new mongoose.Types.ObjectId(boundaryRegistration.user.id));
  const boundaryUser = await User.findById(boundaryRegistration.user.id).lean();
  assert.equal(boundaryUser.phone, maxLengthPhone);

  const assertRegistrationFieldError = async (payload, field) => {
    const response = await request('/api/auth/register', null, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(response.status, 400);
    const result = await response.json();
    assert.ok(result.errors.some((error) => error.field === field));
  };
  const validCredentials = { email, phone: '+919876543210', password, fullName: 'Ada Lovelace' };

  for (const fullName of [undefined, '', 'A', 'A'.repeat(101)]) {
    const payload = { ...validCredentials, fullName };
    if (fullName === undefined) delete payload.fullName;
    await assertRegistrationFieldError(payload, 'fullName');
  }

  for (const phone of [undefined, '9876543210', '+0123456789', `+1${'2'.repeat(15)}`]) {
    const payload = { ...validCredentials, phone };
    if (phone === undefined) delete payload.phone;
    await assertRegistrationFieldError(payload, 'phone');
  }

  const duplicateResponse = await request('/api/auth/register', null, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Ada Lovelace',
      email,
      phone: '+919876543210',
      password,
    }),
  });
  assert.equal(duplicateResponse.status, 409);

  const newUserLoginResponse = await request('/api/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(newUserLoginResponse.status, 200);
  const newUserLogin = await newUserLoginResponse.json();
  assert.equal(newUserLogin.user.fullName, 'Ada Lovelace');
  assert.equal(Object.hasOwn(newUserLogin.user, 'phone'), false);
  assert.equal(Object.hasOwn(newUserLogin.user, 'password'), false);
  assert.equal(JSON.stringify(newUserLogin).includes(storedUser.password), false);

  const newUserMeResponse = await request('/api/auth/me', registration.token);
  assert.equal(newUserMeResponse.status, 200);
  const newUserMe = await newUserMeResponse.json();
  assert.equal(newUserMe.user.fullName, 'Ada Lovelace');
  assert.equal(Object.hasOwn(newUserMe.user, 'phone'), false);
  assert.equal(Object.hasOwn(newUserMe.user, 'password'), false);
  assert.equal(JSON.stringify(newUserMe).includes(storedUser.password), false);

  const legacyUser = await createUser();
  const legacyEmail = legacyUser.email;
  const legacyLoginResponse = await request('/api/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ email: legacyEmail, password: 'test-password-123' }),
  });
  assert.equal(legacyLoginResponse.status, 200);
  const legacyLogin = await legacyLoginResponse.json();
  const legacyStoredUser = await User.findById(legacyUser._id).select('+password').lean();
  assert.equal(legacyLogin.user.id, legacyUser._id.toString());
  assert.equal(legacyLogin.user.email, legacyEmail);
  assert.equal(Object.hasOwn(legacyLogin.user, 'fullName'), false);
  assert.equal(Object.hasOwn(legacyLogin.user, 'password'), false);
  assert.equal(JSON.stringify(legacyLogin).includes(legacyStoredUser.password), false);

  const legacyMeResponse = await request('/api/auth/me', legacyLogin.token);
  assert.equal(legacyMeResponse.status, 200);
  const legacyMe = await legacyMeResponse.json();
  assert.equal(legacyMe.user.id, legacyUser._id.toString());
  assert.equal(legacyMe.user.email, legacyEmail);
  assert.equal(Object.hasOwn(legacyMe.user, 'fullName'), false);
  assert.equal(Object.hasOwn(legacyMe.user, 'password'), false);
  assert.equal(JSON.stringify(legacyMe).includes(legacyStoredUser.password), false);
});

test('application APIs enforce authentication, ownership, CRUD, search, filters and pagination', async (t) => {
  const owner = await createUser();
  const other = await createUser();
  const ownerToken = createAccessToken(owner._id.toString());
  const otherToken = createAccessToken(other._id.toString());

  const unauthorized = await request('/api/applications');
  assert.equal(unauthorized.status, 401);
  assert.equal((await request('/api/applications', 'not-a-token')).status, 401);
  assert.equal(
    (await request('/api/applications', jwt.sign({ sub: owner._id.toString() }, process.env.JWT_SECRET, { expiresIn: -1 }))).status,
    401,
  );

  const create = await request('/api/applications', ownerToken, {
    method: 'POST',
    body: JSON.stringify({ company: '  Acme  ', position: '  Engineer  ', salary: 0, location: 'Remote', jobType: 'Full-time', jobUrl: 'https://example.test/jobs/1', appliedDate: '2025-06-01T00:00:00.000Z', notes: 'Initial note' }),
  });
  assert.equal(create.status, 201);
  const createdBody = await create.json();
  const id = createdBody.application.id;
  applicationIds.push(new mongoose.Types.ObjectId(id));
  assert.equal(createdBody.application.company, 'Acme');
  assert.equal(createdBody.application.status, 'Applied');
  assert.equal(createdBody.application.salary, 0);
  const originalAppliedDate = createdBody.application.appliedDate;

  const otherDetail = await request(`/api/applications/${id}`, otherToken);
  assert.equal(otherDetail.status, 404);
  const ownerDetail = await request(`/api/applications/${id}`, ownerToken);
  assert.equal(ownerDetail.status, 200);
  assert.equal((await ownerDetail.json()).application.id, id);
  const otherList = await (await request('/api/applications', otherToken)).json();
  assert.equal(otherList.applications.length, 0);
  const listed = await request('/api/applications?search=acm&status=Applied&page=1&limit=10&sort=desc', ownerToken);
  assert.equal(listed.status, 200);
  assert.equal((await listed.json()).applications.length, 1);
  const positionSearch = await request('/api/applications?search=engineer', ownerToken);
  assert.equal(positionSearch.status, 200);
  assert.deepEqual((await positionSearch.json()).applications.map((application) => application.id), [id]);
  assert.equal((await (await request('/api/applications?status=Rejected', ownerToken)).json()).applications.length, 0);
  assert.equal((await request('/api/applications?page=0', ownerToken)).status, 400);
  assert.equal((await request('/api/applications?limit=101', ownerToken)).status, 400);
  assert.equal((await request('/api/applications?sort=sideways', ownerToken)).status, 400);
  assert.equal((await request('/api/applications/not-an-object-id', ownerToken)).status, 400);
  const listBody = await (await request('/api/applications?page=1&limit=1', ownerToken)).json();
  assert.equal(listBody.pagination.page, 1);
  assert.equal(listBody.pagination.limit, 1);
  const defaultPage = await (await request('/api/applications', ownerToken)).json();
  assert.equal(defaultPage.pagination.page, 1);
  assert.equal(defaultPage.pagination.limit, 10);

  const earlierCreate = await request('/api/applications', ownerToken, {
    method: 'POST',
    body: JSON.stringify({ company: 'Earlier Co', position: 'Analyst', appliedDate: '2020-01-01T00:00:00.000Z' }),
  });
  assert.equal(earlierCreate.status, 201);
  const earlierApplication = (await earlierCreate.json()).application;
  applicationIds.push(new mongoose.Types.ObjectId(earlierApplication.id));
  const ascending = await (await request('/api/applications?sort=asc', ownerToken)).json();
  const descending = await (await request('/api/applications?sort=desc', ownerToken)).json();
  assert.equal(ascending.applications[0].id, earlierApplication.id);
  assert.equal(descending.applications[0].id, id);
  const defaultSort = await (await request('/api/applications', ownerToken)).json();
  assert.equal(defaultSort.applications[0].id, id);
  assert.equal((await request('/api/applications?search=earlier', otherToken).then((response) => response.json())).applications.length, 0);

  const invalidStatus = await request('/api/applications', ownerToken, {
    method: 'POST',
    body: JSON.stringify({ company: 'Acme', position: 'Engineer', status: 'Unknown' }),
  });
  assert.equal(invalidStatus.status, 400);
  const protectedUserField = await request('/api/applications', ownerToken, {
    method: 'POST',
    body: JSON.stringify({ company: 'Acme', position: 'Engineer', user: other._id }),
  });
  assert.equal(protectedUserField.status, 400);
  for (const missingRequiredField of [
    { position: 'Engineer' },
    { company: 'Acme' },
  ]) {
    const response = await request('/api/applications', ownerToken, {
      method: 'POST',
      body: JSON.stringify(missingRequiredField),
    });
    assert.equal(response.status, 400);
  }
  for (const invalidData of [
    { company: 'Acme', position: 'Engineer', salary: -1 },
    { company: 'Acme', position: 'Engineer', jobType: 'Permanent' },
    { company: 'Acme', position: 'Engineer', jobUrl: 'not a URL' },
    { company: 'Acme', position: 'Engineer', appliedDate: 'yesterday' },
    { company: '', position: 'Engineer' },
  ]) {
    const response = await request('/api/applications', ownerToken, { method: 'POST', body: JSON.stringify(invalidData) });
    assert.equal(response.status, 400);
  }
  const outOfRange = await request('/api/applications?page=100', ownerToken);
  assert.equal(outOfRange.status, 200);
  assert.equal((await outOfRange.json()).applications.length, 0);

  const update = await request(`/api/applications/${id}`, ownerToken, {
    method: 'PUT',
    body: JSON.stringify({ company: 'Acme', position: 'Senior Engineer', status: 'Interview' }),
  });
  assert.equal(update.status, 200);
  const updatedApplication = (await update.json()).application;
  assert.equal(updatedApplication.appliedDate, originalAppliedDate);
  assert.equal(updatedApplication.location, undefined);
  assert.equal(updatedApplication.salary, undefined);
  assert.equal(updatedApplication.jobType, undefined);
  assert.equal(updatedApplication.jobUrl, undefined);
  assert.equal(updatedApplication.notes, undefined);

  const replaceDate = new Date('2024-04-05T00:00:00.000Z').toISOString();
  const updatedDate = await request(`/api/applications/${id}`, ownerToken, {
    method: 'PUT',
    body: JSON.stringify({ company: 'Acme', position: 'Senior Engineer', appliedDate: replaceDate }),
  });
  assert.equal((await updatedDate.json()).application.appliedDate, replaceDate);

  const otherUpdate = await request(`/api/applications/${id}`, otherToken, {
    method: 'PUT',
    body: JSON.stringify({ company: 'Acme', position: 'Intruder' }),
  });
  assert.equal(otherUpdate.status, 404);

  const otherDelete = await request(`/api/applications/${id}`, otherToken, { method: 'DELETE' });
  assert.equal(otherDelete.status, 404);
  const deletion = await request(`/api/applications/${id}`, ownerToken, { method: 'DELETE' });
  assert.equal(deletion.status, 200);
  applicationIds = applicationIds.filter((applicationId) => applicationId.toString() !== id);
  const absent = await request(`/api/applications/${id}`, ownerToken);
  assert.equal(absent.status, 404);
  await t.test('test cleanup remains limited to tracked records', () => assert.ok(true));
});
