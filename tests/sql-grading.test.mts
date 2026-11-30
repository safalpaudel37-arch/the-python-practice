import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readCsvRows } from './helpers/csv';
import { SEED_SQL } from '@/components/sql/seedData';
import { checkSqlAnswer, hasTopLevelOrderBy } from '@/lib/sql/check';

test('all 151 run-graded SQL questions pass with reference answers and reject SELECT 1 WHERE false and comment-only SQL', async () => {
  const db = new PGlite();
  try {
    await db.exec(SEED_SQL);

    const rows = readCsvRows('public/sql_questions_rows.csv');
    const runQs = rows.filter(
      (r) => r.type === 'write_the_code' || r.type === 'fill_in_the_blank' || r.type === 'spot_the_bug',
    );
    assert.equal(runQs.length, 151);

    for (const q of runQs) {
      const ok = await checkSqlAnswer(db, q.answer, q.answer, {
        questionId: q.id,
        alternativeSql: q.alternative_answer || null,
      });
      assert.equal(ok, true, `${q.id} (${q.type}) reference answer should pass`);

      if (q.alternative_answer) {
        const altOk = await checkSqlAnswer(db, q.alternative_answer, q.answer, {
          questionId: q.id,
          alternativeSql: q.alternative_answer,
        });
        assert.equal(altOk, true, `${q.id} alternative_answer should pass`);
      }

      const emptyFalseOk = await checkSqlAnswer(db, 'SELECT 1 WHERE false;', q.answer, {
        questionId: q.id,
        alternativeSql: q.alternative_answer || null,
      });
      assert.equal(emptyFalseOk, false, `${q.id} must reject SELECT 1 WHERE false;`);

      const commentOnlyOk = await checkSqlAnswer(db, '-- just a comment', q.answer, {
        questionId: q.id,
        alternativeSql: q.alternative_answer || null,
      });
      assert.equal(commentOnlyOk, false, `${q.id} must reject comment-only SQL`);
    }
  } finally {
    await db.close();
  }
});

test('SQL grading enforces ORDER BY direction, ignores window OVER ORDER BY, allows alias independence, and verifies DDL/DML mutations', async () => {
  const db = new PGlite();
  try {
    await db.exec(SEED_SQL);

    // Window OVER (ORDER BY ...) must not force top-level order check
    assert.equal(hasTopLevelOrderBy('SELECT id, LAG(amount) OVER (ORDER BY id) FROM sales;'), false);
    assert.equal(hasTopLevelOrderBy('SELECT * FROM (SELECT * FROM employees ORDER BY salary DESC) t;'), false);
    assert.equal(hasTopLevelOrderBy('SELECT name, price FROM products ORDER BY price DESC LIMIT 3;'), true);

    // ORDER BY direction enforcement on SQLS010
    const rows = readCsvRows('public/sql_questions_rows.csv');
    const sqls010 = rows.find((r) => r.id === 'SQLS010')!;
    assert.equal(
      await checkSqlAnswer(db, 'SELECT name, price FROM products ORDER BY price ASC LIMIT 3;', sqls010.answer),
      false,
    );
    assert.equal(
      await checkSqlAnswer(db, 'SELECT name, price FROM products LIMIT 3;', sqls010.answer),
      false,
    );

    // Alias independence on SQLS015
    const sqls015 = rows.find((r) => r.id === 'SQLS015')!;
    assert.equal(
      await checkSqlAnswer(db, 'SELECT AVG(salary) FROM employees;', sqls015.answer),
      true,
    );

    // DML column reordering passes while wrong values fail on SQLS022
    const sqls022 = rows.find((r) => r.id === 'SQLS022')!;
    assert.equal(
      await checkSqlAnswer(
        db,
        "INSERT INTO products (category, name, price) VALUES ('Electronics', 'Laptop', 999.99);",
        sqls022.answer,
      ),
      true,
    );
    assert.equal(
      await checkSqlAnswer(
        db,
        "INSERT INTO products (name, price, category) VALUES ('Wrong', 1, 'Books');",
        sqls022.answer,
      ),
      false,
    );

    // EXPLAIN vs EXPLAIN ANALYZE distinction on SQLA024
    const sqla024 = rows.find((r) => r.id === 'SQLA024')!;
    assert.equal(
      await checkSqlAnswer(db, 'EXPLAIN SELECT * FROM orders WHERE customer_id = 42;', sqla024.answer),
      false,
    );
  } finally {
    await db.close();
  }
});
