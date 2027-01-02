const jsParser = require('@babel/parser');
const tsParser = require('@typescript-eslint/typescript-estree');
const fs = require('fs');
const { expect } = require('chai');
const playwrightParser = require('../src/lib/frameworks/playwright');
const { assert } = require('console');

let source;
let ast;

describe('playwright parser', () => {
  it('should parse basic playwright-js tests', () => {
    source = fs.readFileSync('./example/playwright/basic.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);
    expect(tests[0]).to.include.key('code');
    expect(tests.length).to.equal(4);
    expect(tests[0].code).to.include("test('basic");
    expect(tests[0].name).to.equal('basic test');
  });

  it('should forbid describe.only tests', () => {
    source = `
test.describe.only('my test', () => {
  test('my test', async ({ page }) => {
    await page.goto('https://playwright.dev/');
  });
}); 
    `;

    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    try {
      playwrightParser(ast, '', source);
      assert.fail('Expected an error');
    } catch (err) {
      expect(err.message).to.include('Exclusive tests detected');
    }
  });

  it('should parse basic playwright-ts tests', () => {
    source = fs.readFileSync('./example/playwright/basic.ts').toString();
    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    const tests = playwrightParser(ast, '', source);
    expect(tests[0]).to.include.key('code');
    expect(tests.length).to.equal(1);
    expect(tests[0].code).to.include("test('basic");
    expect(tests[0].name).to.equal('basic test');
  });

  it('should parse multiple playwright-js tests', () => {
    source = fs.readFileSync('./example/playwright/multiple.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);
    expect(tests[0]).to.include.key('code');
    expect(tests.length).to.equal(2);
    expect(tests[0].code).to.include("test('my test");
    expect(tests[0].name).to.equal('my test');
    expect(tests[0].suites.length).to.eql(1);
    expect(tests[0].suites[0]).to.eql('feature foo');
    expect(tests[1].suites[0]).to.eql('feature foo');
  });

  it('should parse multiple playwright-ts tests', () => {
    source = fs.readFileSync('./example/playwright/multiple.ts').toString();
    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    const tests = playwrightParser(ast, '', source);
    expect(tests[0]).to.include.key('code');
    expect(tests.length).to.equal(2);
    expect(tests[0].code).to.include("test('my test");
    expect(tests[0].name).to.equal('my test');
    expect(tests[0].suites.length).to.eql(1);
    expect(tests[0].suites[0]).to.eql('feature foo');
  });

  it('should update playwright suite if no suite set', () => {
    source = fs.readFileSync('./example/playwright/tags-in-title.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);
    expect(tests[0]).to.include.key('code');
    expect(tests.length).to.equal(5);
    const lastTest = tests[tests.length - 1];
    expect(lastTest.suites.length).to.eql(0);
  });

  describe('tags', () => {
    it('should parse playwright-ts test with signle tag on the same line', () => {
      source = fs.readFileSync('./example/playwright/tags.ts').toString();
      const program = tsParser.parse(source, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      ast = {
        program,
        type: 'File',
      };
      const tests = playwrightParser(ast, '', source);

      expect(tests[0].tags).to.have.all.members(['smoke']);
    });

    it('should parse playwright-ts test with opening brace on the same line and signle tag on the next line', () => {
      source = fs.readFileSync('./example/playwright/tags.ts').toString();
      const program = tsParser.parse(source, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      ast = {
        program,
        type: 'File',
      };
      const tests = playwrightParser(ast, '', source);

      expect(tests[1].tags).to.have.all.members(['smoke']);
    });

    it('should parse playwright-ts test with signle tag on the next line', () => {
      source = fs.readFileSync('./example/playwright/tags.ts').toString();
      const program = tsParser.parse(source, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      ast = {
        program,
        type: 'File',
      };
      const tests = playwrightParser(ast, '', source);

      expect(tests[2].tags).to.have.all.members(['smoke']);
    });

    it('should parse playwright-js test with multiple tags', () => {
      source = fs.readFileSync('./example/playwright/tags.ts').toString();
      const program = tsParser.parse(source, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      ast = {
        program,
        type: 'File',
      };
      const tests = playwrightParser(ast, '', source);

      expect(tests[3].tags).to.have.all.members(['smoke', 'regression']);
    });

    it('should parse playwright-js test with multiple tags on multiple lines', () => {
      source = fs.readFileSync('./example/playwright/tags.ts').toString();
      const program = tsParser.parse(source, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      ast = {
        program,
        type: 'File',
      };
      const tests = playwrightParser(ast, '', source);

      expect(tests[4].tags).to.have.all.members(['smoke', 'regression', 'windows']);
    });
  });

  describe('annotations', () => {
    it('should parse playwright test with single annotation', () => {
      source = fs.readFileSync('./example/playwright/annotating_test.ts').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);
      expect(tests[0].annotations).to.deep.equal([
        {
          type: 'annotation type',
          description: 'annotation description',
        },
      ]);
    });

    it('should parse playwright test with multiple annotations', () => {
      source = fs.readFileSync('./example/playwright/annotating_test.ts').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);
      expect(tests[1].annotations).to.deep.equal([
        {
          type: 'annotationType1',
          description: 'annotationDescription1',
        },
        {
          type: 'annotationType2',
          description: 'annotationDescription2',
        },
      ]);
    });

    it('should skip annotations from variables and spreads', () => {
      source = `
        const issue = { type: 'issue', description: 'BUG-1' };
        test('with dynamic annotations', {
          tag: '@smoke',
          annotation: [issue, ...extra, { ...issue, type: 'perf', description: 'slow' }],
        }, async () => {});
      `;
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);
      expect(tests[0].tags).to.deep.equal(['smoke']);
      expect(tests[0].annotations).to.deep.equal([{ type: 'perf', description: 'slow' }]);
    });
  });

  it('should parse playwright-ts tests with params', () => {
    source = fs.readFileSync('./example/playwright/params.ts').toString();
    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    const tests = playwrightParser(ast, '', source);

    expect(tests[0].name).to.equal('check ${i} on "${pageUrl}" page');
  });

  it('should parse playwright-js tests with annotation', () => {
    source = fs.readFileSync('./example/playwright/annotations.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);

    expect(tests[1].name).to.equal('my skip test @first');
    expect(tests[1].suites.length).to.eql(1);
    // code captures the full test body, not just the signature line
    expect(tests[1].code).to.include("test.skip('my skip test @first', async ({ page }) => {");
    expect(tests[1].code).to.include("await expect(page).toHaveURL('https://my.start.url/');");
  });

  it('should parse playwright-js tests with annotation including fixme', () => {
    source = fs.readFileSync('./example/playwright/annotations.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);

    expect(tests[2].name).to.equal('my fixme test @third');
    expect(tests[2].suites.length).to.eql(1);
    // code captures the full test body, not just the signature line
    expect(tests[2].code).to.include("test.fixme('my fixme test @third', async ({ page }) => {");
    expect(tests[2].code).to.include("await expect(page).toHaveURL('https://my.start.url/');");
  });

  it('should parse playwright-ts tests with annotations', () => {
    source = fs.readFileSync('./example/playwright/annotations.ts').toString();
    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    const tests = playwrightParser(ast, '', source);

    expect(tests[1].code).to.include("test.skip('my skip test @first");
    expect(tests[1].name).to.equal('my skip test @first');

    expect(tests[2].code).to.include("test.fixme('my fixme test @third");
    expect(tests[2].name).to.equal('my fixme test @third');
  });

  it('should parse playwright test with test.skip annotation inside a test', () => {
    source = fs.readFileSync('./example/playwright/annotations.ts').toString();
    const program = tsParser.parse(source, {
      sourceType: 'unambiguous',
      loc: true,
      range: true,
      tokens: true,
    });
    ast = {
      program,
      type: 'File',
    };
    const tests = playwrightParser(ast, '', source);

    expect(tests[3].code).to.include("test('test with test.skip annonation inside', async () => {");
    expect(tests[3].name).to.equal('test with test.skip annonation inside');
  });

  for (const modifier of ['skip', 'fixme', 'fail', 'slow']) {
    it(`ignores boolean test.${modifier} conditions in TypeScript without dropping named tests`, () => {
      source = `
        test('outer', async () => {
          test.${modifier}(true, 'enabled');
          test.${modifier}(false, 'disabled');
        });
        test.${modifier}('true', async () => {});
      `;
      const program = tsParser.parse(source, { loc: true, range: true, tokens: true });
      const tests = playwrightParser({ program, type: 'File' }, '', source);

      expect(tests.map(t => t.name)).to.deep.equal(['outer', 'true']);
    });
  }

  it('should parse playwright-js tests with skip() annotation for the description and test sections', () => {
    source = fs.readFileSync('./example/playwright/skip.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);
    // Condition 1: test.describe.skip => all inner tests skipped
    expect(tests[0].skipped).to.be.true;
    expect(tests[1].skipped).to.be.true;
    expect(tests[2].skipped).to.be.true;
    // Condition 2: test.describe.skip + 1 inner skip => all inner tests skipped
    expect(tests[3].skipped).to.be.true;
    expect(tests[4].skipped).to.be.true;
    expect(tests[5].skipped).to.be.true;
    // Condition 3: 1 inner skip => only 1 skipped
    expect(tests[6].skipped).to.be.false;
    expect(tests[7].skipped).to.be.true;
    expect(tests[8].skipped).to.be.false;
  });

  it('should parse playwright-js tests with fixme() annotation for the description and test sections', () => {
    source = fs.readFileSync('./example/playwright/fixme.js').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source);
    // Condition 1: test.describe.fixme => all inner tests skipped
    expect(tests[0].skipped).to.be.true;
    expect(tests[1].skipped).to.be.true;
    expect(tests[2].skipped).to.be.true;
    // Condition 2: test.describe.fixme + 1 inner fixme + 1 inner skip => all inner tests skipped
    expect(tests[3].skipped).to.be.true;
    expect(tests[4].skipped).to.be.true;
    expect(tests[5].skipped).to.be.true;
    // Condition 3: 1 inner fixme => only 1 skipped
    expect(tests[6].skipped).to.be.false;
    expect(tests[7].skipped).to.be.true;
    expect(tests[8].skipped).to.be.false;
  });

  context('Parse Playwright hooks code - default opts', () => {
    let fileSource, fileAst;
    before(() => {
      fileSource = fs.readFileSync('./example/playwright/hooks.js').toString();
      fileAst = jsParser.parse(fileSource, { sourceType: 'unambiguous' });
    });

    it('should include beforeAll hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource);
      // first test
      expect(tests[0].code).to.include("test.beforeAll('run before', async () => {");
      expect(tests[0].code).to.include("console.log('Ran before');");
      expect(tests[0].code).to.include("await page.locator('#btnBeforeAll').click();");
      // second test
      expect(tests[1].code).to.include("test.beforeAll('run before', async () => {");
      expect(tests[1].code).to.include("console.log('Ran before');");
      expect(tests[1].code).to.include("await page.locator('#btnBeforeAll').click();");
    });

    it('should include beforeEach hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource);
      // first test
      expect(tests[0].code).to.include('test.beforeEach(async ({ page }) => {');
      expect(tests[0].code).to.include("console.log('Ran beforeEach');");
      expect(tests[0].code).to.include("await page.locator('#btnBeforeEach').click();");
      // second test
      expect(tests[1].code).to.include('test.beforeEach(async ({ page }) => {');
      expect(tests[1].code).to.include("console.log('Ran beforeEach');");
      expect(tests[1].code).to.include("await page.locator('#btnBeforeEach').click();");
    });

    it('should include afterAll hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource);
      // first test
      expect(tests[0].code).to.include('test.afterAll(async () => {');
      expect(tests[0].code).to.include("console.log('Ran afterAll');");
      expect(tests[0].code).to.include("await page.locator('#btnafterAll').click();");
      // second test
      expect(tests[1].code).to.include('test.afterAll(async () => {');
      expect(tests[1].code).to.include("console.log('Ran afterAll');");
      expect(tests[1].code).to.include("await page.locator('#btnafterAll').click();");
    });
  });

  context('[opts.noHooks = true] Parse Playwright hooks code', () => {
    let fileSource, fileAst;
    before(() => {
      fileSource = fs.readFileSync('./example/playwright/hooks.js').toString();
      fileAst = jsParser.parse(fileSource, { sourceType: 'unambiguous' });
    });

    it('should exclude beforeAll hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource, { noHooks: true });
      // first test
      expect(tests[0].code).to.not.include("test.beforeAll('run before', async () => {\n");
      // second test
      expect(tests[1].code).to.not.include("test.beforeAll('run before', async () => {\n");
    });

    it('should exclude beforeEach hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource, { noHooks: true });
      // first test
      expect(tests[0].code).to.not.include('test.beforeEach(async ({ page }) => {');
      // second test
      expect(tests[1].code).to.not.include('test.beforeEach(async ({ page }) => {');
    });

    it('should exclude afterAll hook code', () => {
      const tests = playwrightParser(fileAst, '', fileSource, { noHooks: true });
      // first test
      expect(tests[0].code).to.not.include('test.afterAll(async () => {');
      // second test
      expect(tests[1].code).to.not.include('test.afterAll(async () => {');
    });
  });

  context('Default playwright file parsing ', () => {
    it('should parse basic playwright-ts DEMO tests ("todo" name as part of inner function args)', () => {
      const fileSource = fs.readFileSync('./example/playwright/demo-todo.ts').toString();
      const program = tsParser.parse(fileSource, {
        sourceType: 'unambiguous',
        loc: true,
        range: true,
        tokens: true,
      });
      const fileAst = {
        program,
        type: 'File',
      };

      const tests = playwrightParser(fileAst, '', fileSource);

      expect(tests[0]).to.include.key('code');
      expect(tests[0].suites[0]).to.equal('Mark all as completed');
      expect(tests[0].name).to.equal('should allow me to mark all items as completed');
    });

    it('should return suite name if used test.describe without parallel mode', () => {
      source = fs.readFileSync('./example/playwright/basic.js').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);

      expect(tests[1].suites[0]).to.equal('Main suite no parallel');
    });

    it('should return suite name if used test.describe.parallel mode', () => {
      source = fs.readFileSync('./example/playwright/basic.js').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);

      expect(tests[2].suites[0]).to.equal('Main suite parallel option');
    });
    it('should return suite name if used test.describe.serial mode', () => {
      source = fs.readFileSync('./example/playwright/basic.js').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous' });
      const tests = playwrightParser(ast, '', source);

      expect(tests[3].suites[0]).to.equal('Main suite serial option');
    });
  });

  context('test with --line-numbers option', () => {
    let fileSource, fileAst;

    before(() => {
      fileSource = fs.readFileSync('./example/playwright/hooks.js').toString();
      fileAst = jsParser.parse(fileSource, { sourceType: 'unambiguous' });
    });

    it('[lineNumbers=true opts] each section should include line-number as part of code section', () => {
      const tests = playwrightParser(fileAst, '', fileSource, { lineNumbers: true });
      // first test only
      expect(tests[0].code).to.include("13:     test('my test #1', async ({ page }) => {");
      expect(tests[0].code).to.include("14:         expect(page.url()).toBe('https://www.programsbuzz.com/');");
      // by default hooks include line number too
      expect(tests[0].code).to.include('8:     test.beforeEach(async ({ page }) => {');
      expect(tests[0].code).to.include("3:     test.beforeAll('run before', async () => {");
      expect(tests[0].code).to.include('21:     test.afterAll(async () => {');
      // second test
      expect(tests[1].code).to.include("17:     test('my test #2', async ({ page }) => {");
    });

    it('[no SET the lineNumbers opts] should exclude line-number', () => {
      const tests = playwrightParser(fileAst, '', fileSource);
      // first test only
      expect(tests[0].code).to.not.include("13:     test('my test #1', async ({ page }) => {");
      // no lines
      expect(tests[0].code).to.include("test('my test #1', async ({ page }) => {");
    });
    // multiple options
    it('[noHooks=true + lineNumbers=true opts] line-number as part of code section', () => {
      const tests = playwrightParser(fileAst, '', fileSource, { lineNumbers: true, noHooks: true });
      // first test only
      expect(tests[0].code).to.include("13:     test('my test #1', async ({ page }) => {");
      // no includes hook code
      expect(tests[0].code).to.not.include('8:     test.beforeEach(async ({ page }) => {');
    });
  });

  it('should parse playwright test with custom alias (fixture/test name)', () => {
    source = fs.readFileSync('./example/playwright/custom-fixture-name.ts').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous' });
    const tests = playwrightParser(ast, '', source, { testAlias: ['customTestName'] });

    expect(tests.length).to.equal(1);
  });

  it('should parse annotations (.skip/.fixme/.fail) on a custom test alias', () => {
    source = fs.readFileSync('./example/playwright/custom-fixture-annotations.ts').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] });
    const tests = playwrightParser(ast, '', source, { testAlias: ['testFixture'] });

    const byName = name => tests.find(t => t.name === name);

    expect(tests.length).to.equal(5);
    expect(byName('plain alias test').skipped).to.be.false;
    expect(byName('skipped alias test').skipped).to.be.true;
    expect(byName('fixme alias test').skipped).to.be.true;
    expect(byName('failing alias test').skipped).to.be.false; // .fail still runs
    expect(byName('fixme test inside alias suite').skipped).to.be.true;
    expect(byName('fixme test inside alias suite').suites).to.deep.equal(['alias suite']);
  });

  it('should not parse custom alias annotations when the alias is not configured', () => {
    source = fs.readFileSync('./example/playwright/custom-fixture-annotations.ts').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] });
    const tests = playwrightParser(ast, '', source);

    expect(tests.length).to.equal(0);
  });

  describe('annotations status (.skip/.fixme/.fail/.slow)', () => {
    let tests;

    beforeEach(() => {
      source = fs.readFileSync('./example/playwright/annotations-status.ts').toString();
      ast = jsParser.parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] });
      tests = playwrightParser(ast, '', source);
    });

    const byName = name => tests.find(t => t.name === name);

    it('registers every named test exactly once (runtime no-title forms excluded)', () => {
      // 5 named tests; inline `test.fail()` / `test.skip()` / `test.slow()` without a title add nothing
      expect(tests.length).to.equal(5);
      expect(tests.map(t => t.name)).to.deep.equal([
        'plain test',
        'expected to fail test',
        'slow test',
        'runtime annotations have no title',
        'fail inside skipped suite',
      ]);
    });

    it('keeps .fail tests runnable (not skipped)', () => {
      expect(byName('expected to fail test').skipped).to.be.false;
    });

    it('keeps .slow tests runnable (not skipped)', () => {
      expect(byName('slow test').skipped).to.be.false;
    });

    it('treats .fail inside a skipped suite as skipped', () => {
      const test = byName('fail inside skipped suite');
      expect(test.skipped).to.be.true;
      expect(test.suites).to.deep.equal(['skipped suite']);
    });

    it('ignores runtime `test.fail()` / `test.skip()` / `test.slow()` calls without a title', () => {
      const test = byName('runtime annotations have no title');
      expect(test).to.not.be.undefined;
      expect(test.skipped).to.be.false;
    });
  });

  it('should not leak a skipped suite onto sibling tests declared after it', () => {
    source = fs.readFileSync('./example/playwright/sibling-after-skipped-suite.ts').toString();
    ast = jsParser.parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] });
    const tests = playwrightParser(ast, '', source);

    const byName = name => tests.find(t => t.name === name);

    expect(byName('inside skipped suite').skipped).to.be.true;
    expect(byName('inside skipped suite').suites).to.deep.equal(['skipped suite']);
    // siblings declared after the suite closed must not inherit it
    expect(byName('sibling after skipped suite').skipped).to.be.false;
    expect(byName('sibling after skipped suite').suites).to.deep.equal([]);
    expect(byName('failing sibling after skipped suite').skipped).to.be.false;
    expect(byName('failing sibling after skipped suite').suites).to.deep.equal([]);
  });

  it('should not crash when test is assigned to a variable or inside an array (regression for issue #1)', () => {
    const source = `
      // This works normally
      test('works', () => {});

      // This might fail if getTestProps relies on ExpressionStatement
      const t = test('fails?', () => {});
      
      // Or inside a block not being an expression statement?
      [test('in array', () => {})];
    `;

    ast = jsParser.parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] });

    // Should not throw
    const tests = playwrightParser(ast, '', source);

    expect(tests).to.be.an('array');
    expect(tests.length).to.be.greaterThan(0);
    expect(tests[0].name).to.equal('works');
  });
});
