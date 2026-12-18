'use strict';
const express = require('express');
const crypto = require('crypto');

module.exports = function (app) {
  // Safe to add even if server.js already parses bodies
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const projects = {}; // { projectName: [issue, ...] }
  const FIELDS = ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text'];
  const list = (name) => (projects[name] = projects[name] || []);

  app.route('/api/issues/:project')

    .get(function (req, res) {
      let issues = list(req.params.project);
      Object.keys(req.query).forEach((key) => {
        let val = req.query[key];
        if (key === 'open') val = String(val) === 'true';
        issues = issues.filter((i) => i[key] === val);
      });
      res.json(issues);
    })

    .post(function (req, res) {
      const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;
      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }
      const now = new Date();
      const issue = {
        _id: crypto.randomBytes(12).toString('hex'),
        issue_title,
        issue_text,
        created_by,
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        created_on: now,
        updated_on: now,
        open: true
      };
      list(req.params.project).push(issue);
      res.json(issue);
    })

    .put(function (req, res) {
      const { _id } = req.body;
      if (!_id) return res.json({ error: 'missing _id' });

      const updates = {};
      FIELDS.forEach((f) => {
        if (req.body[f] !== undefined && req.body[f] !== '') updates[f] = req.body[f];
      });
      if (req.body.open !== undefined && req.body.open !== '') {
        updates.open = String(req.body.open) === 'true';
      }
      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id });
      }

      const issue = list(req.params.project).find((i) => i._id === _id);
      if (!issue) return res.json({ error: 'could not update', _id });

      Object.assign(issue, updates, { updated_on: new Date() });
      res.json({ result: 'successfully updated', _id });
    })

    .delete(function (req, res) {
      const { _id } = req.body;
      if (!_id) return res.json({ error: 'missing _id' });

      const issues = list(req.params.project);
      const idx = issues.findIndex((i) => i._id === _id);
      if (idx === -1) return res.json({ error: 'could not delete', _id });

      issues.splice(idx, 1);
      res.json({ result: 'successfully deleted', _id });
    });
};
