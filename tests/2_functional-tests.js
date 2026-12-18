const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

const P = '/api/issues/apitest';
const req = () => chai.request(server);
const make = (extra) =>
  req().post(P).send(Object.assign(
    { issue_title: 'Title', issue_text: 'Text', created_by: 'Tester' }, extra));

suite('Functional Tests', function () {
  suite('POST /api/issues/{project}', function () {
    test('Create an issue with every field', async () => {
      const res = await make({ assigned_to: 'Joe', status_text: 'In QA' });
      assert.equal(res.status, 200);
      assert.equal(res.body.issue_title, 'Title');
      assert.equal(res.body.issue_text, 'Text');
      assert.equal(res.body.created_by, 'Tester');
      assert.equal(res.body.assigned_to, 'Joe');
      assert.equal(res.body.status_text, 'In QA');
      assert.equal(res.body.open, true);
      assert.property(res.body, '_id');
      assert.property(res.body, 'created_on');
      assert.property(res.body, 'updated_on');
    });

    test('Create an issue with only required fields', async () => {
      const res = await make();
      assert.equal(res.body.assigned_to, '');
      assert.equal(res.body.status_text, '');
      assert.equal(res.body.open, true);
    });

    test('Create an issue with missing required fields', async () => {
      const res = await req().post(P).send({ issue_title: 'Only title' });
      assert.deepEqual(res.body, { error: 'required field(s) missing' });
    });
  });

  suite('GET /api/issues/{project}', function () {
    test('View issues on a project', async () => {
      await make();
      const res = await req().get(P);
      assert.isArray(res.body);
      assert.isAtLeast(res.body.length, 1);
      ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text',
       'created_on', 'updated_on', 'open', '_id'].forEach((k) => assert.property(res.body[0], k));
    });

    test('View issues on a project with one filter', async () => {
      await make({ created_by: 'FilterUser' });
      const res = await req().get(P + '?created_by=FilterUser');
      assert.isAtLeast(res.body.length, 1);
      res.body.forEach((i) => assert.equal(i.created_by, 'FilterUser'));
    });

    test('View issues on a project with multiple filters', async () => {
      await make({ created_by: 'Multi', assigned_to: 'Sam' });
      const res = await req().get(P + '?created_by=Multi&assigned_to=Sam&open=true');
      assert.isAtLeast(res.body.length, 1);
      res.body.forEach((i) => {
        assert.equal(i.created_by, 'Multi');
        assert.equal(i.assigned_to, 'Sam');
        assert.equal(i.open, true);
      });
    });
  });

  suite('PUT /api/issues/{project}', function () {
    test('Update one field on an issue', async () => {
      const issue = (await make()).body;
      const res = await req().put(P).send({ _id: issue._id, issue_text: 'Changed' });
      assert.deepEqual(res.body, { result: 'successfully updated', _id: issue._id });
    });

    test('Update multiple fields on an issue', async () => {
      const issue = (await make()).body;
      const res = await req().put(P).send({ _id: issue._id, issue_title: 'New', open: false });
      assert.deepEqual(res.body, { result: 'successfully updated', _id: issue._id });
    });

    test('Update an issue with missing _id', async () => {
      const res = await req().put(P).send({ issue_text: 'No id' });
      assert.deepEqual(res.body, { error: 'missing _id' });
    });

    test('Update an issue with no fields to update', async () => {
      const issue = (await make()).body;
      const res = await req().put(P).send({ _id: issue._id });
      assert.deepEqual(res.body, { error: 'no update field(s) sent', _id: issue._id });
    });

    test('Update an issue with an invalid _id', async () => {
      const res = await req().put(P).send({ _id: 'bad-id', issue_text: 'x' });
      assert.deepEqual(res.body, { error: 'could not update', _id: 'bad-id' });
    });
  });

  suite('DELETE /api/issues/{project}', function () {
    test('Delete an issue', async () => {
      const issue = (await make()).body;
      const res = await req().delete(P).send({ _id: issue._id });
      assert.deepEqual(res.body, { result: 'successfully deleted', _id: issue._id });
    });

    test('Delete an issue with an invalid _id', async () => {
      const res = await req().delete(P).send({ _id: 'bad-id' });
      assert.deepEqual(res.body, { error: 'could not delete', _id: 'bad-id' });
    });

    test('Delete an issue with missing _id', async () => {
      const res = await req().delete(P).send({});
      assert.deepEqual(res.body, { error: 'missing _id' });
    });
  });
});
