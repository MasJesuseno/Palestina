'use strict';

const { query } = require('../config/db');

async function getActiveFaqs() {
  return query(
    `SELECT id, question, question_en, answer, answer_en, sort_order, is_active, updated_at
     FROM faqs
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  );
}

async function getAllFaqsForAdmin() {
  return query(
    `SELECT id, question, question_en, answer, answer_en, sort_order, is_active, updated_at
     FROM faqs
     ORDER BY sort_order ASC, id ASC`
  );
}

async function getFaqById(id) {
  const rows = await query(
    `SELECT id, question, question_en, answer, answer_en, sort_order, is_active, updated_at
     FROM faqs
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createFaq({ question, question_en, answer, answer_en, sort_order, is_active }) {
  const result = await query(
    `INSERT INTO faqs (question, question_en, answer, answer_en, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [question, question_en || null, answer, answer_en || null, Number(sort_order) || 0, is_active ? 1 : 0]
  );
  return result.insertId;
}

async function updateFaq(id, { question, question_en, answer, answer_en, sort_order, is_active }) {
  await query(
    `UPDATE faqs
     SET question = ?, question_en = ?, answer = ?, answer_en = ?, sort_order = ?, is_active = ?
     WHERE id = ?`,
    [question, question_en || null, answer, answer_en || null, Number(sort_order) || 0, is_active ? 1 : 0, id]
  );
}

async function deleteFaq(id) {
  await query('DELETE FROM faqs WHERE id = ?', [id]);
}

async function countFaqs() {
  const rows = await query('SELECT COUNT(*) AS total FROM faqs');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  getActiveFaqs,
  getAllFaqsForAdmin,
  getFaqById,
  createFaq,
  updateFaq,
  deleteFaq,
  countFaqs,
};
